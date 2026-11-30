import "server-only";

import { asc, eq } from "drizzle-orm";
import { db, withTransaction } from "@/db";
import { client, clientTimelineItem, timelineTemplateItem } from "@/db/app-schema";
import { addDaysToIsoDate } from "@/lib/time";
import type {
  CreateClientTimelineItemInput,
  CreateTimelineTemplateItemInput,
  DeleteClientTimelineItemInput,
  DeleteTimelineTemplateItemInput,
  RecalculateClientTimelineInput,
  ReorderTimelineTemplateItemsInput,
  UpdateClientTimelineItemInput,
  UpdateTimelineTemplateItemInput,
} from "@/lib/timeline";
import { DalError, requireDalFounderSession } from "./_auth";
import { logActivity } from "./activity";
import {
  toClientTimelineItemDto,
  toTimelineTemplateItemDto,
  type ClientTimelineItemDto,
  type TimelineTemplateItemDto,
} from "./dto";

export async function listTimelineTemplateItems(): Promise<TimelineTemplateItemDto[]> {
  await requireDalFounderSession();

  const rows = await db
    .select()
    .from(timelineTemplateItem)
    .orderBy(asc(timelineTemplateItem.sort), asc(timelineTemplateItem.dayOffset));

  return rows.map(toTimelineTemplateItemDto);
}

export async function createTimelineTemplateItem(
  input: CreateTimelineTemplateItemInput,
): Promise<TimelineTemplateItemDto> {
  const session = await requireDalFounderSession();

  const allRows = await db.select({ sort: timelineTemplateItem.sort }).from(timelineTemplateItem);
  const maxSort = allRows.reduce((max, row) => Math.max(max, row.sort), 0);

  const [created] = await db
    .insert(timelineTemplateItem)
    .values({
      label: input.label,
      dayOffset: input.dayOffset,
      sort: maxSort + 10,
    })
    .returning();

  if (!created) {
    throw new DalError("CONFLICT", "Failed to create timeline milestone.");
  }

  await logActivity({
    actorType: "user",
    actorUserId: session.user.id,
    action: "timeline_template.created",
    targetType: "timeline_template_item",
    targetId: created.id,
    meta: { label: created.label, dayOffset: created.dayOffset },
  });

  return toTimelineTemplateItemDto(created);
}

export async function updateTimelineTemplateItem(
  input: UpdateTimelineTemplateItemInput,
): Promise<TimelineTemplateItemDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select()
    .from(timelineTemplateItem)
    .where(eq(timelineTemplateItem.id, input.id))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Timeline template item not found.");
  }

  const [updated] = await db
    .update(timelineTemplateItem)
    .set({
      label: input.label ?? existing.label,
      dayOffset: input.dayOffset ?? existing.dayOffset,
    })
    .where(eq(timelineTemplateItem.id, existing.id))
    .returning();

  if (!updated) {
    throw new DalError("CONFLICT", "Failed to update timeline template item.");
  }

  await logActivity({
    actorType: "user",
    actorUserId: session.user.id,
    action: "timeline_template.updated",
    targetType: "timeline_template_item",
    targetId: updated.id,
    meta: { label: updated.label, dayOffset: updated.dayOffset },
  });

  return toTimelineTemplateItemDto(updated);
}

export async function deleteTimelineTemplateItem(
  input: DeleteTimelineTemplateItemInput,
): Promise<{ id: string }> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select()
    .from(timelineTemplateItem)
    .where(eq(timelineTemplateItem.id, input.id))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Timeline template item not found.");
  }

  await db.delete(timelineTemplateItem).where(eq(timelineTemplateItem.id, existing.id));

  await logActivity({
    actorType: "user",
    actorUserId: session.user.id,
    action: "timeline_template.deleted",
    targetType: "timeline_template_item",
    targetId: existing.id,
    meta: { label: existing.label },
  });

  return { id: existing.id };
}

export async function reorderTimelineTemplateItems(
  input: ReorderTimelineTemplateItemsInput,
): Promise<TimelineTemplateItemDto[]> {
  const session = await requireDalFounderSession();

  await withTransaction(async (tx) => {
    for (let i = 0; i < input.orderedIds.length; i++) {
      const id = input.orderedIds[i];
      if (!id) continue;
      await tx
        .update(timelineTemplateItem)
        .set({ sort: (i + 1) * 10 })
        .where(eq(timelineTemplateItem.id, id));
    }

    await logActivity(
      {
        actorType: "user",
        actorUserId: session.user.id,
        action: "timeline_template.reordered",
        targetType: "timeline_template_item",
      },
      tx,
    );
  });

  return listTimelineTemplateItems();
}

export async function createClientTimelineItem(
  input: CreateClientTimelineItemInput,
): Promise<ClientTimelineItemDto> {
  const session = await requireDalFounderSession();

  const [clientRow] = await db
    .select({ id: client.id })
    .from(client)
    .where(eq(client.id, input.clientId))
    .limit(1);

  if (!clientRow) {
    throw new DalError("NOT_FOUND", "Client not found.");
  }

  const existingRows = await db
    .select({ sort: clientTimelineItem.sort })
    .from(clientTimelineItem)
    .where(eq(clientTimelineItem.clientId, clientRow.id));
  const maxSort = existingRows.reduce((max, row) => Math.max(max, row.sort), 0);

  const [created] = await db
    .insert(clientTimelineItem)
    .values({
      clientId: clientRow.id,
      label: input.label,
      date: input.date,
      sort: maxSort + 10,
    })
    .returning();

  if (!created) {
    throw new DalError("CONFLICT", "Failed to add timeline milestone.");
  }

  await logActivity({
    clientId: clientRow.id,
    actorType: "user",
    actorUserId: session.user.id,
    action: "timeline.item_added",
    targetType: "client_timeline_item",
    targetId: created.id,
    meta: { label: created.label, date: created.date },
  });

  return toClientTimelineItemDto(created);
}

export async function updateClientTimelineItem(
  input: UpdateClientTimelineItemInput,
): Promise<ClientTimelineItemDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select()
    .from(clientTimelineItem)
    .where(eq(clientTimelineItem.id, input.id))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Timeline item not found.");
  }

  const [updated] = await db
    .update(clientTimelineItem)
    .set({
      label: input.label,
      date: input.date,
    })
    .where(eq(clientTimelineItem.id, existing.id))
    .returning();

  if (!updated) {
    throw new DalError("CONFLICT", "Failed to update timeline item.");
  }

  await logActivity({
    clientId: updated.clientId,
    actorType: "user",
    actorUserId: session.user.id,
    action: "timeline.item_updated",
    targetType: "client_timeline_item",
    targetId: updated.id,
    meta: { label: updated.label, date: updated.date },
  });

  return toClientTimelineItemDto(updated);
}

export async function deleteClientTimelineItem(
  input: DeleteClientTimelineItemInput,
): Promise<{ id: string; clientId: string }> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select()
    .from(clientTimelineItem)
    .where(eq(clientTimelineItem.id, input.id))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Timeline item not found.");
  }

  await db.delete(clientTimelineItem).where(eq(clientTimelineItem.id, existing.id));

  await logActivity({
    clientId: existing.clientId,
    actorType: "user",
    actorUserId: session.user.id,
    action: "timeline.item_removed",
    targetType: "client_timeline_item",
    targetId: existing.id,
    meta: { label: existing.label },
  });

  return { id: existing.id, clientId: existing.clientId };
}

export async function recalculateClientTimeline(
  input: RecalculateClientTimelineInput,
): Promise<ClientTimelineItemDto[]> {
  const session = await requireDalFounderSession();

  const [[clientRow], templateRows] = await Promise.all([
    db
      .select({ id: client.id, startDate: client.startDate })
      .from(client)
      .where(eq(client.id, input.clientId))
      .limit(1),
    db
      .select()
      .from(timelineTemplateItem)
      .orderBy(asc(timelineTemplateItem.sort), asc(timelineTemplateItem.dayOffset)),
  ]);

  if (!clientRow) {
    throw new DalError("NOT_FOUND", "Client not found.");
  }

  return withTransaction(async (tx) => {
    await tx.delete(clientTimelineItem).where(eq(clientTimelineItem.clientId, clientRow.id));

    let insertedRows: Array<typeof clientTimelineItem.$inferSelect> = [];
    if (templateRows.length > 0) {
      insertedRows = await tx
        .insert(clientTimelineItem)
        .values(
          templateRows.map((tpl) => ({
            clientId: clientRow.id,
            label: tpl.label,
            date: addDaysToIsoDate(clientRow.startDate, tpl.dayOffset),
            sort: tpl.sort,
          })),
        )
        .returning();
    }

    await logActivity(
      {
        clientId: clientRow.id,
        actorType: "user",
        actorUserId: session.user.id,
        action: "timeline.recalculated",
        targetType: "client",
        targetId: clientRow.id,
        meta: { count: insertedRows.length },
      },
      tx,
    );

    return insertedRows.map(toClientTimelineItemDto);
  });
}
