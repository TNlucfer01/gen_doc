import "server-only";

import { asc, eq } from "drizzle-orm";
import { db, withTransaction } from "@/db";
import { checklistTemplateItem, client, clientChecklistItem } from "@/db/app-schema";
import type {
  CreateChecklistTemplateItemInput,
  CreateClientChecklistItemInput,
  DeleteChecklistTemplateItemInput,
  DeleteClientChecklistItemInput,
  ReorderChecklistTemplateItemsInput,
  ToggleClientChecklistItemInput,
  UpdateChecklistTemplateItemInput,
  UpdateClientChecklistItemInput,
} from "@/lib/checklist";
import { FIRST_HOUR_OFFSET_MINUTES, FIRST_WEEK_OFFSET_MINUTES, addMinutes } from "@/lib/time";
import { DalError, requireDalFounderSession } from "./_auth";
import { logActivity } from "./activity";
import {
  toChecklistTemplateItemDto,
  toClientChecklistItemDto,
  type ChecklistTemplateItemDto,
  type ClientChecklistItemDto,
} from "./dto";

export async function listChecklistTemplateItems(): Promise<ChecklistTemplateItemDto[]> {
  await requireDalFounderSession();

  const rows = await db
    .select()
    .from(checklistTemplateItem)
    .orderBy(asc(checklistTemplateItem.sort), asc(checklistTemplateItem.label));

  return rows.map(toChecklistTemplateItemDto);
}

export async function createChecklistTemplateItem(
  input: CreateChecklistTemplateItemInput,
): Promise<ChecklistTemplateItemDto> {
  const session = await requireDalFounderSession();

  const allRows = await db.select({ sort: checklistTemplateItem.sort }).from(checklistTemplateItem);
  const maxSort = allRows.reduce((max, row) => Math.max(max, row.sort), 0);

  const [created] = await db
    .insert(checklistTemplateItem)
    .values({
      section: input.section,
      groupLabel: input.groupLabel,
      label: input.label,
      dueOffsetMinutes: input.dueOffsetMinutes,
      templateId: input.templateId ?? null,
      marker: input.marker ?? null,
      sort: maxSort + 10,
    })
    .returning();

  if (!created) {
    throw new DalError("CONFLICT", "Failed to create checklist template item.");
  }

  await logActivity({
    actorType: "user",
    actorUserId: session.user.id,
    action: "checklist_template.created",
    targetType: "checklist_template_item",
    targetId: created.id,
    meta: { label: created.label },
  });

  return toChecklistTemplateItemDto(created);
}

export async function updateChecklistTemplateItem(
  input: UpdateChecklistTemplateItemInput,
): Promise<ChecklistTemplateItemDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select()
    .from(checklistTemplateItem)
    .where(eq(checklistTemplateItem.id, input.id))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Checklist template item not found.");
  }

  const [updated] = await db
    .update(checklistTemplateItem)
    .set({
      section: input.section ?? existing.section,
      groupLabel: input.groupLabel ?? existing.groupLabel,
      label: input.label ?? existing.label,
      dueOffsetMinutes: input.dueOffsetMinutes ?? existing.dueOffsetMinutes,
      templateId: input.templateId !== undefined ? input.templateId : existing.templateId,
      marker: input.marker !== undefined ? input.marker : existing.marker,
    })
    .where(eq(checklistTemplateItem.id, existing.id))
    .returning();

  if (!updated) {
    throw new DalError("CONFLICT", "Failed to update checklist template item.");
  }

  await logActivity({
    actorType: "user",
    actorUserId: session.user.id,
    action: "checklist_template.updated",
    targetType: "checklist_template_item",
    targetId: updated.id,
    meta: { label: updated.label },
  });

  return toChecklistTemplateItemDto(updated);
}

export async function deleteChecklistTemplateItem(
  input: DeleteChecklistTemplateItemInput,
): Promise<{ id: string }> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select()
    .from(checklistTemplateItem)
    .where(eq(checklistTemplateItem.id, input.id))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Checklist template item not found.");
  }

  await db.delete(checklistTemplateItem).where(eq(checklistTemplateItem.id, existing.id));

  await logActivity({
    actorType: "user",
    actorUserId: session.user.id,
    action: "checklist_template.deleted",
    targetType: "checklist_template_item",
    targetId: existing.id,
    meta: { label: existing.label },
  });

  return { id: existing.id };
}

export async function reorderChecklistTemplateItems(
  input: ReorderChecklistTemplateItemsInput,
): Promise<ChecklistTemplateItemDto[]> {
  const session = await requireDalFounderSession();

  await withTransaction(async (tx) => {
    for (let i = 0; i < input.orderedIds.length; i++) {
      const id = input.orderedIds[i];
      if (!id) continue;
      await tx
        .update(checklistTemplateItem)
        .set({ sort: (i + 1) * 10 })
        .where(eq(checklistTemplateItem.id, id));
    }

    await logActivity(
      {
        actorType: "user",
        actorUserId: session.user.id,
        action: "checklist_template.reordered",
        targetType: "checklist_template_item",
      },
      tx,
    );
  });

  return listChecklistTemplateItems();
}

export async function toggleClientChecklistItem(
  input: ToggleClientChecklistItemInput,
): Promise<ClientChecklistItemDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select()
    .from(clientChecklistItem)
    .where(eq(clientChecklistItem.id, input.id))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Checklist item not found.");
  }

  const [updated] = await db
    .update(clientChecklistItem)
    .set({
      doneAt: input.done ? new Date() : null,
      doneBy: input.done ? session.user.id : null,
    })
    .where(eq(clientChecklistItem.id, existing.id))
    .returning();

  if (!updated) {
    throw new DalError("CONFLICT", "Failed to update checklist item.");
  }

  await logActivity({
    clientId: updated.clientId,
    actorType: "user",
    actorUserId: session.user.id,
    action: input.done ? "checklist.item_completed" : "checklist.item_reopened",
    targetType: "client_checklist_item",
    targetId: updated.id,
    meta: { label: updated.label },
  });

  return toClientChecklistItemDto(updated);
}

export async function createClientChecklistItem(
  input: CreateClientChecklistItemInput,
): Promise<ClientChecklistItemDto> {
  const session = await requireDalFounderSession();

  const [clientRow] = await db
    .select({ id: client.id, saidYesAt: client.saidYesAt })
    .from(client)
    .where(eq(client.id, input.clientId))
    .limit(1);

  if (!clientRow) {
    throw new DalError("NOT_FOUND", "Client not found.");
  }

  const existingItems = await db
    .select({ sort: clientChecklistItem.sort })
    .from(clientChecklistItem)
    .where(eq(clientChecklistItem.clientId, clientRow.id));
  const maxSort = existingItems.reduce((max, row) => Math.max(max, row.sort), 0);

  const defaultOffset =
    input.section === "first_hour" ? FIRST_HOUR_OFFSET_MINUTES : FIRST_WEEK_OFFSET_MINUTES;
  const dueAt = addMinutes(clientRow.saidYesAt, input.dueOffsetMinutes ?? defaultOffset);

  const [created] = await db
    .insert(clientChecklistItem)
    .values({
      clientId: clientRow.id,
      section: input.section,
      groupLabel: input.groupLabel,
      label: input.label,
      dueAt,
      documentId: input.documentId ?? null,
      sort: maxSort + 10,
    })
    .returning();

  if (!created) {
    throw new DalError("CONFLICT", "Failed to add checklist item.");
  }

  await logActivity({
    clientId: clientRow.id,
    actorType: "user",
    actorUserId: session.user.id,
    action: "checklist.item_added",
    targetType: "client_checklist_item",
    targetId: created.id,
    meta: { label: created.label },
  });

  return toClientChecklistItemDto(created);
}

export async function updateClientChecklistItem(
  input: UpdateClientChecklistItemInput,
): Promise<ClientChecklistItemDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select()
    .from(clientChecklistItem)
    .where(eq(clientChecklistItem.id, input.id))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Checklist item not found.");
  }

  const [updated] = await db
    .update(clientChecklistItem)
    .set({
      section: input.section ?? existing.section,
      groupLabel: input.groupLabel ?? existing.groupLabel,
      label: input.label ?? existing.label,
    })
    .where(eq(clientChecklistItem.id, existing.id))
    .returning();

  if (!updated) {
    throw new DalError("CONFLICT", "Failed to update checklist item.");
  }

  await logActivity({
    clientId: updated.clientId,
    actorType: "user",
    actorUserId: session.user.id,
    action: "checklist.item_updated",
    targetType: "client_checklist_item",
    targetId: updated.id,
    meta: { label: updated.label },
  });

  return toClientChecklistItemDto(updated);
}

export async function deleteClientChecklistItem(
  input: DeleteClientChecklistItemInput,
): Promise<{ id: string; clientId: string }> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select()
    .from(clientChecklistItem)
    .where(eq(clientChecklistItem.id, input.id))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Checklist item not found.");
  }

  await db.delete(clientChecklistItem).where(eq(clientChecklistItem.id, existing.id));

  await logActivity({
    clientId: existing.clientId,
    actorType: "user",
    actorUserId: session.user.id,
    action: "checklist.item_removed",
    targetType: "client_checklist_item",
    targetId: existing.id,
    meta: { label: existing.label },
  });

  return { id: existing.id, clientId: existing.clientId };
}
