import "server-only";

import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  agreementAcceptance,
  client,
  clientDocument,
  clientTimelineItem,
  fieldDefinition,
  settings,
  template,
} from "@/db/app-schema";
import type {
  CreateDocumentFromTemplateInput,
  DeleteClientDocumentInput,
  ToggleDocumentPortalVisibilityInput,
  UpdateClientDocumentInput,
} from "@/lib/documents";
import { fillTemplateDoc, findPresentMissingMarkers } from "@/lib/render/fill";
import { formatIstDate } from "@/lib/time";
import { sanitizeTiptapDoc } from "@/lib/tiptap/schema";
import { DalError, requireDalFounderSession } from "./_auth";
import { logActivity } from "./activity";
import {
  toClientDetailDto,
  toClientDocumentDto,
  toFieldDefinitionDto,
  toSettingsDto,
  type ClientDetailDto,
  type ClientDocumentDto,
  type FieldDefinitionDto,
  type SettingsDto,
} from "./dto";

const uuidSchema = z.string().uuid();

export interface ClientDocumentSummaryDto extends ClientDocumentDto {
  missingCount: number;
  missingLabels: string[];
  acceptedAt: string | null;
  acceptedByName: string | null;
  acceptedIp?: string | null;
}

export interface ClientDocumentWorkspaceData {
  document: ClientDocumentSummaryDto;
  client: ClientDetailDto;
  fields: FieldDefinitionDto[];
  settings: SettingsDto;
}

export async function listClientDocuments(clientId: string): Promise<ClientDocumentSummaryDto[]> {
  await requireDalFounderSession();

  const parsed = uuidSchema.safeParse(clientId);
  if (!parsed.success) {
    return [];
  }

  const [docRows, fieldRows, acceptanceRows] = await Promise.all([
    db
      .select()
      .from(clientDocument)
      .where(eq(clientDocument.clientId, parsed.data))
      .orderBy(asc(clientDocument.createdAt), asc(clientDocument.title)),
    db.select().from(fieldDefinition).orderBy(asc(fieldDefinition.sort)),
    db
      .select({
        clientDocumentId: agreementAcceptance.clientDocumentId,
        acceptedAt: agreementAcceptance.acceptedAt,
        typedName: agreementAcceptance.typedName,
      })
      .from(agreementAcceptance)
      .innerJoin(clientDocument, eq(agreementAcceptance.clientDocumentId, clientDocument.id))
      .where(eq(clientDocument.clientId, parsed.data)),
  ]);

  const fields = fieldRows.map(toFieldDefinitionDto);
  const acceptanceMap = new Map(
    acceptanceRows.map((row) => [
      row.clientDocumentId,
      {
        acceptedAt: row.acceptedAt.toISOString(),
        typedName: row.typedName,
      },
    ]),
  );

  return docRows.map((row) => {
    const dto = toClientDocumentDto(row);
    const missing = findPresentMissingMarkers(sanitizeTiptapDoc(dto.content), fields);
    const acceptance = acceptanceMap.get(dto.id);
    return {
      ...dto,
      missingCount: missing.count,
      missingLabels: missing.markers.map((marker) => marker.label),
      acceptedAt: acceptance?.acceptedAt ?? null,
      acceptedByName: acceptance?.typedName ?? null,
    };
  });
}

export async function getClientDocumentWorkspace(
  documentId: string,
): Promise<ClientDocumentWorkspaceData | null> {
  await requireDalFounderSession();

  const parsed = uuidSchema.safeParse(documentId);
  if (!parsed.success) {
    return null;
  }

  const [docRow] = await db
    .select()
    .from(clientDocument)
    .where(eq(clientDocument.id, parsed.data))
    .limit(1);

  if (!docRow) {
    return null;
  }

  const [[clientRow], fieldRows, [acceptanceRow], settingsRows] = await Promise.all([
    db.select().from(client).where(eq(client.id, docRow.clientId)).limit(1),
    db.select().from(fieldDefinition).orderBy(asc(fieldDefinition.sort)),
    db
      .select({
        acceptedAt: agreementAcceptance.acceptedAt,
        typedName: agreementAcceptance.typedName,
        ip: agreementAcceptance.ip,
      })
      .from(agreementAcceptance)
      .where(eq(agreementAcceptance.clientDocumentId, docRow.id))
      .limit(1),
    db.select().from(settings).limit(1),
  ]);

  if (!clientRow) {
    return null;
  }

  const fields = fieldRows.map(toFieldDefinitionDto);
  const dto = toClientDocumentDto(docRow);
  const missing = findPresentMissingMarkers(sanitizeTiptapDoc(dto.content), fields);

  const settingsDto: SettingsDto = settingsRows[0]
    ? toSettingsDto(settingsRows[0])
    : {
        id: "00000000-0000-4000-8000-000000000001",
        companyName: "Your Company",
        logoDataUrl: null,
        brandColor: "#2563eb",
        contactEmail: null,
        contactPhone: null,
        address: null,
        defaultBookingUrl: null,
        updatedAt: new Date(0).toISOString(),
      };

  return {
    document: {
      ...dto,
      missingCount: missing.count,
      missingLabels: missing.markers.map((marker) => marker.label),
      acceptedAt: acceptanceRow?.acceptedAt.toISOString() ?? null,
      acceptedByName: acceptanceRow?.typedName ?? null,
      acceptedIp: acceptanceRow?.ip ?? null,
    },
    client: toClientDetailDto(clientRow),
    fields,
    settings: settingsDto,
  };
}

export async function createDocumentFromTemplate(
  input: CreateDocumentFromTemplateInput,
): Promise<ClientDocumentSummaryDto> {
  const session = await requireDalFounderSession();

  const [[clientRow], [tplRow], fieldRows, timelineRows] = await Promise.all([
    db.select().from(client).where(eq(client.id, input.clientId)).limit(1),
    db.select().from(template).where(eq(template.id, input.templateId)).limit(1),
    db.select().from(fieldDefinition).orderBy(asc(fieldDefinition.sort)),
    db
      .select()
      .from(clientTimelineItem)
      .where(eq(clientTimelineItem.clientId, input.clientId))
      .orderBy(asc(clientTimelineItem.sort), asc(clientTimelineItem.date)),
  ]);

  if (!clientRow) {
    throw new DalError("NOT_FOUND", "Client not found.");
  }
  if (!tplRow || tplRow.archivedAt !== null) {
    throw new DalError("NOT_FOUND", "Template not found or archived.");
  }

  const fields = fieldRows.map(toFieldDefinitionDto);
  const defaultTitle =
    tplRow.kind === "progress_update"
      ? `Progress update – ${formatIstDate(new Date())}`
      : tplRow.name;
  const resolvedTitle = input.title?.trim() || defaultTitle;

  const filled = fillTemplateDoc(sanitizeTiptapDoc(tplRow.content), {
    fields,
    values: clientRow.fieldValues,
    timeline: timelineRows.map((item) => ({
      label: item.label,
      date: item.date,
    })),
  });

  const [created] = await db
    .insert(clientDocument)
    .values({
      clientId: clientRow.id,
      templateId: tplRow.id,
      kind: tplRow.kind,
      title: resolvedTitle,
      content: filled.doc as unknown as Record<string, unknown>,
      showInPortal: input.showInPortal ?? tplRow.defaultShowInPortal,
      updatedBy: session.user.id,
    })
    .returning();

  if (!created) {
    throw new DalError("CONFLICT", "Failed to create document from template.");
  }

  await logActivity({
    clientId: clientRow.id,
    actorType: "user",
    actorUserId: session.user.id,
    action: "document.created",
    targetType: "client_document",
    targetId: created.id,
    meta: { title: created.title, kind: created.kind, templateId: tplRow.id },
  });

  const dto = toClientDocumentDto(created);
  return {
    ...dto,
    missingCount: filled.missingFields.length,
    missingLabels: filled.missingFields.map((item) => item.label),
    acceptedAt: null,
    acceptedByName: null,
  };
}

export async function updateClientDocument(
  input: UpdateClientDocumentInput,
): Promise<ClientDocumentSummaryDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select()
    .from(clientDocument)
    .where(eq(clientDocument.id, input.id))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Document not found.");
  }

  if (existing.lockedAt !== null) {
    throw new DalError(
      "FORBIDDEN",
      "This document is locked after acceptance and cannot be edited.",
    );
  }

  const nextContent =
    input.content !== undefined
      ? (sanitizeTiptapDoc(input.content) as unknown as Record<string, unknown>)
      : existing.content;

  const [updated] = await db
    .update(clientDocument)
    .set({
      title: input.title ?? existing.title,
      content: nextContent,
      updatedBy: session.user.id,
    })
    .where(eq(clientDocument.id, existing.id))
    .returning();

  if (!updated) {
    throw new DalError("CONFLICT", "Failed to save document.");
  }

  const fieldRows = await db.select().from(fieldDefinition).orderBy(asc(fieldDefinition.sort));
  const fields = fieldRows.map(toFieldDefinitionDto);
  const dto = toClientDocumentDto(updated);
  const missing = findPresentMissingMarkers(sanitizeTiptapDoc(dto.content), fields);

  await logActivity({
    clientId: updated.clientId,
    actorType: "user",
    actorUserId: session.user.id,
    action: "document.edited",
    targetType: "client_document",
    targetId: updated.id,
    meta: { title: updated.title },
  });

  return {
    ...dto,
    missingCount: missing.count,
    missingLabels: missing.markers.map((marker) => marker.label),
    acceptedAt: null,
    acceptedByName: null,
  };
}

export async function toggleDocumentPortalVisibility(
  input: ToggleDocumentPortalVisibilityInput,
): Promise<ClientDocumentSummaryDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select()
    .from(clientDocument)
    .where(eq(clientDocument.id, input.id))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Document not found.");
  }

  const [updated] = await db
    .update(clientDocument)
    .set({
      showInPortal: input.showInPortal,
      updatedBy: session.user.id,
    })
    .where(eq(clientDocument.id, existing.id))
    .returning();

  if (!updated) {
    throw new DalError("CONFLICT", "Failed to update portal visibility.");
  }

  const [fieldRows, [acceptanceRow]] = await Promise.all([
    db.select().from(fieldDefinition).orderBy(asc(fieldDefinition.sort)),
    db
      .select({
        acceptedAt: agreementAcceptance.acceptedAt,
        typedName: agreementAcceptance.typedName,
      })
      .from(agreementAcceptance)
      .where(eq(agreementAcceptance.clientDocumentId, updated.id))
      .limit(1),
  ]);

  const fields = fieldRows.map(toFieldDefinitionDto);
  const dto = toClientDocumentDto(updated);
  const missing = findPresentMissingMarkers(sanitizeTiptapDoc(dto.content), fields);

  await logActivity({
    clientId: updated.clientId,
    actorType: "user",
    actorUserId: session.user.id,
    action: "document.portal_visibility_changed",
    targetType: "client_document",
    targetId: updated.id,
    meta: { showInPortal: updated.showInPortal },
  });

  return {
    ...dto,
    missingCount: missing.count,
    missingLabels: missing.markers.map((marker) => marker.label),
    acceptedAt: acceptanceRow?.acceptedAt.toISOString() ?? null,
    acceptedByName: acceptanceRow?.typedName ?? null,
  };
}

export async function deleteClientDocument(
  input: DeleteClientDocumentInput,
): Promise<{ id: string; clientId: string }> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select()
    .from(clientDocument)
    .where(eq(clientDocument.id, input.id))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Document not found.");
  }

  if (existing.lockedAt !== null) {
    throw new DalError("FORBIDDEN", "Locked documents cannot be deleted.");
  }

  await db.delete(clientDocument).where(eq(clientDocument.id, existing.id));

  await logActivity({
    clientId: existing.clientId,
    actorType: "user",
    actorUserId: session.user.id,
    action: "document.deleted",
    targetType: "client_document",
    targetId: existing.id,
    meta: { title: existing.title, kind: existing.kind },
  });

  return { id: existing.id, clientId: existing.clientId };
}

export async function recordDocumentTextExport(documentId: string): Promise<void> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select({
      id: clientDocument.id,
      clientId: clientDocument.clientId,
      title: clientDocument.title,
    })
    .from(clientDocument)
    .where(eq(clientDocument.id, documentId))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Document not found.");
  }

  await logActivity({
    clientId: existing.clientId,
    actorType: "user",
    actorUserId: session.user.id,
    action: "document.exported",
    targetType: "client_document",
    targetId: existing.id,
    meta: { format: "text", title: existing.title },
  });
}
