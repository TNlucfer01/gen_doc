import "server-only";

import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, withTransaction } from "@/db";
import {
  checklistTemplateItem,
  client,
  clientChecklistItem,
  clientDocument,
  clientTimelineItem,
  fieldDefinition,
  settings,
  template,
  timelineTemplateItem,
} from "@/db/app-schema";
import {
  validateDynamicClientFields,
  type CreateClientInput,
  type DeleteClientInput,
  type ResetClientPortalPinInput,
  type ToggleClientPortalInput,
  type UpdateClientFieldsInput,
  type UpdateClientStatusInput,
} from "@/lib/clients";
import { generatePortalPin, generatePortalToken, hashPortalPin } from "@/lib/portal-pin";
import { fillTemplateDoc, refillMissingMarkersInDoc } from "@/lib/render/fill";
import { addDaysToIsoDate, addMinutes, parseDateValue } from "@/lib/time";
import { sanitizeTiptapDoc } from "@/lib/tiptap/schema";
import { DalError, requireDalFounderSession } from "./_auth";
import { logActivity } from "./activity";
import {
  toClientChecklistItemDto,
  toClientDetailDto,
  toClientSummaryDto,
  toClientTimelineItemDto,
  toFieldDefinitionDto,
  type ClientChecklistItemDto,
  type ClientDetailDto,
  type ClientSummaryDto,
  type ClientTimelineItemDto,
} from "./dto";

const uuidSchema = z.string().uuid();

export interface CreateClientResult {
  client: ClientDetailDto;
  plainPin: string;
  portalUrl: string;
  generatedDocumentsCount: number;
}

export async function listClients(includeArchived = true): Promise<ClientSummaryDto[]> {
  await requireDalFounderSession();

  const rows = includeArchived
    ? await db.select().from(client).orderBy(desc(client.saidYesAt), asc(client.clientName))
    : await db
        .select()
        .from(client)
        .where(isNull(client.archivedAt))
        .orderBy(desc(client.saidYesAt), asc(client.clientName));

  return rows.map(toClientSummaryDto);
}

export async function getClientById(id: string): Promise<ClientDetailDto | null> {
  await requireDalFounderSession();

  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success) {
    return null;
  }

  const [row] = await db.select().from(client).where(eq(client.id, parsed.data)).limit(1);
  return row ? toClientDetailDto(row) : null;
}

export async function createClient(
  input: CreateClientInput,
  baseUrl: string,
): Promise<CreateClientResult> {
  const session = await requireDalFounderSession();

  const saidYesDate = parseDateValue(input.saidYesAt);
  if (!saidYesDate) {
    throw new DalError("VALIDATION", "Said yes date & time is invalid.", {
      saidYesAt: ["Please enter a valid date and time."],
    });
  }

  const startDateObj = parseDateValue(input.startDate);
  if (!startDateObj) {
    throw new DalError("VALIDATION", "Start date is invalid.", {
      startDate: ["Please enter a valid YYYY-MM-DD start date."],
    });
  }

  const [activeFieldRows, autoTemplates, checklistTemplates, timelineTemplates, settingsRows] =
    await Promise.all([
      db
        .select()
        .from(fieldDefinition)
        .where(isNull(fieldDefinition.archivedAt))
        .orderBy(asc(fieldDefinition.sort), asc(fieldDefinition.key)),
      db
        .select()
        .from(template)
        .where(and(isNull(template.archivedAt), eq(template.autoCreate, true)))
        .orderBy(asc(template.sort), asc(template.name)),
      db.select().from(checklistTemplateItem).orderBy(asc(checklistTemplateItem.sort)),
      db.select().from(timelineTemplateItem).orderBy(asc(timelineTemplateItem.sort)),
      db.select().from(settings).limit(1),
    ]);

  const activeFields = activeFieldRows.map(toFieldDefinitionDto);
  const dynamicValidation = validateDynamicClientFields(input.fieldValues, activeFields);
  if (!dynamicValidation.ok) {
    const firstMsg =
      Object.values(dynamicValidation.fieldErrors)[0]?.[0] ?? "Please check the required fields.";
    throw new DalError("VALIDATION", firstMsg, dynamicValidation.fieldErrors);
  }

  const portalToken = generatePortalToken();
  const plainPin = generatePortalPin();
  const portalPinHash = await hashPortalPin(plainPin);
  const normalizedBaseUrl = baseUrl.replace(/\/+$/, "");
  const portalUrl = `${normalizedBaseUrl}/p/${portalToken}`;

  const mergedFieldValues: Record<string, string> = {};
  for (const field of activeFields) {
    const submitted = input.fieldValues[field.key];
    if (typeof submitted === "string") {
      mergedFieldValues[field.key] = submitted.trim();
    } else if (field.key === "booking_link" && settingsRows[0]?.defaultBookingUrl) {
      mergedFieldValues[field.key] = settingsRows[0].defaultBookingUrl;
    } else {
      mergedFieldValues[field.key] = field.defaultValue ?? "";
    }
  }

  mergedFieldValues.client_name = input.clientName;
  mergedFieldValues.project_name = input.projectName;
  mergedFieldValues.said_yes_at = saidYesDate.toISOString();
  mergedFieldValues.start_date = input.startDate;
  mergedFieldValues.portal_link = portalUrl;

  const computedTimeline = timelineTemplates.map((item) => ({
    label: item.label,
    date: addDaysToIsoDate(input.startDate, item.dayOffset),
    sort: item.sort,
  }));

  const createdResult = await withTransaction(async (tx) => {
    const [createdClient] = await tx
      .insert(client)
      .values({
        status: "onboarding",
        saidYesAt: saidYesDate,
        startDate: input.startDate,
        fieldValues: mergedFieldValues,
        clientName: input.clientName,
        projectName: input.projectName,
        portalToken,
        portalPinHash,
        portalEnabled: true,
        createdBy: session.user.id,
      })
      .returning();

    if (!createdClient) {
      throw new DalError("CONFLICT", "Failed to create client record.");
    }

    if (computedTimeline.length > 0) {
      await tx.insert(clientTimelineItem).values(
        computedTimeline.map((item) => ({
          clientId: createdClient.id,
          label: item.label,
          date: item.date,
          sort: item.sort,
        })),
      );
    }

    const docIdByTemplateId = new Map<string, string>();
    let generatedDocumentsCount = 0;

    for (const tpl of autoTemplates) {
      const filled = fillTemplateDoc(sanitizeTiptapDoc(tpl.content), {
        values: mergedFieldValues,
        fields: activeFields,
        timeline: computedTimeline,
      });

      const [insertedDoc] = await tx
        .insert(clientDocument)
        .values({
          clientId: createdClient.id,
          templateId: tpl.id,
          kind: tpl.kind,
          title: tpl.name,
          content: filled.doc as unknown as Record<string, unknown>,
          showInPortal: tpl.defaultShowInPortal,
          updatedBy: session.user.id,
        })
        .returning({ id: clientDocument.id });

      if (insertedDoc) {
        docIdByTemplateId.set(tpl.id, insertedDoc.id);
        generatedDocumentsCount++;
      }
    }

    if (checklistTemplates.length > 0) {
      await tx.insert(clientChecklistItem).values(
        checklistTemplates.map((item) => ({
          clientId: createdClient.id,
          section: item.section,
          groupLabel: item.groupLabel,
          label: item.label,
          dueAt: addMinutes(saidYesDate, item.dueOffsetMinutes),
          documentId: item.templateId ? (docIdByTemplateId.get(item.templateId) ?? null) : null,
          marker: item.marker ?? null,
          sort: item.sort,
        })),
      );
    }

    await logActivity(
      {
        clientId: createdClient.id,
        actorType: "user",
        actorUserId: session.user.id,
        action: "client.created",
        targetType: "client",
        targetId: createdClient.id,
        meta: {
          clientName: createdClient.clientName,
          projectName: createdClient.projectName,
          generatedDocumentsCount,
        },
      },
      tx,
    );

    return {
      client: toClientDetailDto(createdClient),
      generatedDocumentsCount,
    };
  });

  return {
    client: createdResult.client,
    plainPin,
    portalUrl,
    generatedDocumentsCount: createdResult.generatedDocumentsCount,
  };
}

export async function listClientTimeline(clientId: string): Promise<ClientTimelineItemDto[]> {
  await requireDalFounderSession();

  const parsed = uuidSchema.safeParse(clientId);
  if (!parsed.success) {
    return [];
  }

  const rows = await db
    .select()
    .from(clientTimelineItem)
    .where(eq(clientTimelineItem.clientId, parsed.data))
    .orderBy(asc(clientTimelineItem.sort), asc(clientTimelineItem.date));

  return rows.map(toClientTimelineItemDto);
}

export async function listClientChecklist(clientId: string): Promise<ClientChecklistItemDto[]> {
  await requireDalFounderSession();

  const parsed = uuidSchema.safeParse(clientId);
  if (!parsed.success) {
    return [];
  }

  const rows = await db
    .select()
    .from(clientChecklistItem)
    .where(eq(clientChecklistItem.clientId, parsed.data))
    .orderBy(asc(clientChecklistItem.sort));

  return rows.map(toClientChecklistItemDto);
}

export async function updateClientFields(
  input: UpdateClientFieldsInput,
  baseUrl: string,
): Promise<{ client: ClientDetailDto; refilledDocumentsCount: number }> {
  const session = await requireDalFounderSession();

  const [existing] = await db.select().from(client).where(eq(client.id, input.id)).limit(1);
  if (!existing) {
    throw new DalError("NOT_FOUND", "Client not found.");
  }

  const saidYesDate = parseDateValue(input.saidYesAt);
  if (!saidYesDate) {
    throw new DalError("VALIDATION", "Said yes date & time is invalid.", {
      saidYesAt: ["Please enter a valid date and time."],
    });
  }

  const startDateObj = parseDateValue(input.startDate);
  if (!startDateObj) {
    throw new DalError("VALIDATION", "Start date is invalid.", {
      startDate: ["Please enter a valid YYYY-MM-DD start date."],
    });
  }

  const allFieldRows = await db
    .select()
    .from(fieldDefinition)
    .orderBy(asc(fieldDefinition.sort), asc(fieldDefinition.key));
  const allFields = allFieldRows.map(toFieldDefinitionDto);

  const dynamicValidation = validateDynamicClientFields(input.fieldValues, allFields);
  if (!dynamicValidation.ok) {
    const firstMsg =
      Object.values(dynamicValidation.fieldErrors)[0]?.[0] ?? "Please check the required fields.";
    throw new DalError("VALIDATION", firstMsg, dynamicValidation.fieldErrors);
  }

  const normalizedBaseUrl = baseUrl.replace(/\/+$/, "");
  const portalUrl = `${normalizedBaseUrl}/p/${existing.portalToken}`;

  const mergedFieldValues: Record<string, string> = { ...existing.fieldValues };
  for (const field of allFields) {
    const submitted = input.fieldValues[field.key];
    if (typeof submitted === "string") {
      mergedFieldValues[field.key] = submitted.trim();
    }
  }
  mergedFieldValues.client_name = input.clientName;
  mergedFieldValues.project_name = input.projectName;
  mergedFieldValues.said_yes_at = saidYesDate.toISOString();
  mergedFieldValues.start_date = input.startDate;
  mergedFieldValues.portal_link = portalUrl;

  return withTransaction(async (tx) => {
    const [updated] = await tx
      .update(client)
      .set({
        clientName: input.clientName,
        projectName: input.projectName,
        saidYesAt: saidYesDate,
        startDate: input.startDate,
        fieldValues: mergedFieldValues,
      })
      .where(eq(client.id, existing.id))
      .returning();

    if (!updated) {
      throw new DalError("CONFLICT", "Failed to update client fields.");
    }

    let refilledDocumentsCount = 0;
    if (input.refillMissingMarkers) {
      const unlockedDocs = await tx
        .select()
        .from(clientDocument)
        .where(and(eq(clientDocument.clientId, existing.id), isNull(clientDocument.lockedAt)));

      for (const docRow of unlockedDocs) {
        const refilled = refillMissingMarkersInDoc(sanitizeTiptapDoc(docRow.content), {
          fields: allFields,
          values: mergedFieldValues,
        });
        if (refilled.replacedCount > 0) {
          await tx
            .update(clientDocument)
            .set({
              content: refilled.doc as unknown as Record<string, unknown>,
              updatedBy: session.user.id,
            })
            .where(eq(clientDocument.id, docRow.id));
          refilledDocumentsCount++;
        }
      }
    }

    await logActivity(
      {
        clientId: updated.id,
        actorType: "user",
        actorUserId: session.user.id,
        action: "client.fields_updated",
        targetType: "client",
        targetId: updated.id,
        meta: { refilledDocumentsCount },
      },
      tx,
    );

    return {
      client: toClientDetailDto(updated),
      refilledDocumentsCount,
    };
  });
}

export async function refillClientMissingMarkers(
  clientId: string,
): Promise<{ refilledDocumentsCount: number }> {
  const session = await requireDalFounderSession();

  const parsed = uuidSchema.safeParse(clientId);
  if (!parsed.success) {
    throw new DalError("NOT_FOUND", "Client not found.");
  }

  const [existing] = await db.select().from(client).where(eq(client.id, parsed.data)).limit(1);
  if (!existing) {
    throw new DalError("NOT_FOUND", "Client not found.");
  }

  const allFieldRows = await db
    .select()
    .from(fieldDefinition)
    .orderBy(asc(fieldDefinition.sort), asc(fieldDefinition.key));
  const allFields = allFieldRows.map(toFieldDefinitionDto);

  return withTransaction(async (tx) => {
    const unlockedDocs = await tx
      .select()
      .from(clientDocument)
      .where(and(eq(clientDocument.clientId, existing.id), isNull(clientDocument.lockedAt)));

    let refilledDocumentsCount = 0;
    for (const docRow of unlockedDocs) {
      const refilled = refillMissingMarkersInDoc(sanitizeTiptapDoc(docRow.content), {
        fields: allFields,
        values: existing.fieldValues,
      });
      if (refilled.replacedCount > 0) {
        await tx
          .update(clientDocument)
          .set({
            content: refilled.doc as unknown as Record<string, unknown>,
            updatedBy: session.user.id,
          })
          .where(eq(clientDocument.id, docRow.id));
        refilledDocumentsCount++;
      }
    }

    if (refilledDocumentsCount > 0) {
      await logActivity(
        {
          clientId: existing.id,
          actorType: "user",
          actorUserId: session.user.id,
          action: "client.markers_refilled",
          targetType: "client",
          targetId: existing.id,
          meta: { refilledDocumentsCount },
        },
        tx,
      );
    }

    return { refilledDocumentsCount };
  });
}

export async function updateClientStatus(input: UpdateClientStatusInput): Promise<ClientDetailDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db.select().from(client).where(eq(client.id, input.id)).limit(1);
  if (!existing) {
    throw new DalError("NOT_FOUND", "Client not found.");
  }

  const [updated] = await db
    .update(client)
    .set({
      status: input.status,
      archivedAt: input.status === "archived" ? new Date() : null,
    })
    .where(eq(client.id, existing.id))
    .returning();

  if (!updated) {
    throw new DalError("CONFLICT", "Failed to update client status.");
  }

  await logActivity({
    clientId: updated.id,
    actorType: "user",
    actorUserId: session.user.id,
    action: "client.status_changed",
    targetType: "client",
    targetId: updated.id,
    meta: { from: existing.status, to: updated.status },
  });

  return toClientDetailDto(updated);
}

export async function deleteClient(input: DeleteClientInput): Promise<{ id: string }> {
  const session = await requireDalFounderSession();

  const [existing] = await db.select().from(client).where(eq(client.id, input.id)).limit(1);
  if (!existing) {
    throw new DalError("NOT_FOUND", "Client not found.");
  }

  if (input.confirmName.trim() !== existing.clientName.trim()) {
    throw new DalError("VALIDATION", "Typed name does not match the client name.", {
      confirmName: [`Please type "${existing.clientName}" exactly to confirm deletion.`],
    });
  }

  await db.delete(client).where(eq(client.id, existing.id));

  await logActivity({
    clientId: null,
    actorType: "user",
    actorUserId: session.user.id,
    action: "client.deleted",
    targetType: "client",
    targetId: existing.id,
    meta: { clientName: existing.clientName, projectName: existing.projectName },
  });

  return { id: existing.id };
}

export async function toggleClientPortal(input: ToggleClientPortalInput): Promise<ClientDetailDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db.select().from(client).where(eq(client.id, input.id)).limit(1);
  if (!existing) {
    throw new DalError("NOT_FOUND", "Client not found.");
  }

  const [updated] = await db
    .update(client)
    .set({
      portalEnabled: input.enabled,
      updatedAt: new Date(),
    })
    .where(eq(client.id, existing.id))
    .returning();

  if (!updated) {
    throw new DalError("NOT_FOUND", "Client not found.");
  }

  await logActivity({
    clientId: updated.id,
    actorType: "user",
    actorUserId: session.user.id,
    action: "client.portal_toggled",
    targetType: "client",
    targetId: updated.id,
    meta: { enabled: input.enabled },
  });

  return toClientDetailDto(updated);
}

export async function resetClientPortalPin(
  input: ResetClientPortalPinInput,
): Promise<{ client: ClientDetailDto; portalPin: string }> {
  const session = await requireDalFounderSession();

  const [existing] = await db.select().from(client).where(eq(client.id, input.id)).limit(1);
  if (!existing) {
    throw new DalError("NOT_FOUND", "Client not found.");
  }

  const portalPin = generatePortalPin();
  const portalPinHash = await hashPortalPin(portalPin);
  const hadLock = existing.pinFailedCount > 0 || existing.pinLockedUntil !== null;

  const [updated] = await db
    .update(client)
    .set({
      portalPinHash,
      pinFailedCount: 0,
      pinLockedUntil: null,
      updatedAt: new Date(),
    })
    .where(eq(client.id, existing.id))
    .returning();

  if (!updated) {
    throw new DalError("NOT_FOUND", "Client not found.");
  }

  await logActivity({
    clientId: updated.id,
    actorType: "user",
    actorUserId: session.user.id,
    action: "client.pin_reset",
    targetType: "client",
    targetId: updated.id,
    meta: { clearedLock: hadLock },
  });

  return {
    client: toClientDetailDto(updated),
    portalPin,
  };
}
