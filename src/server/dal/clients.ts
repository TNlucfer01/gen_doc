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
import { validateDynamicClientFields, type CreateClientInput } from "@/lib/clients";
import { generatePortalPin, generatePortalToken, hashPortalPin } from "@/lib/portal-pin";
import { fillTemplateDoc } from "@/lib/render/fill";
import { addDaysToIsoDate, addMinutes, parseDateValue } from "@/lib/time";
import { sanitizeTiptapDoc } from "@/lib/tiptap/schema";
import { DalError, requireDalFounderSession } from "./_auth";
import { logActivity } from "./activity";
import {
  toClientDetailDto,
  toClientSummaryDto,
  toFieldDefinitionDto,
  type ClientDetailDto,
  type ClientSummaryDto,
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
