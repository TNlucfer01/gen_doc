"use server";

import { revalidatePath } from "next/cache";
import {
  createClientTimelineItemSchema,
  createTimelineTemplateItemSchema,
  deleteClientTimelineItemSchema,
  deleteTimelineTemplateItemSchema,
  recalculateClientTimelineSchema,
  reorderTimelineTemplateItemsSchema,
  updateClientTimelineItemSchema,
  updateTimelineTemplateItemSchema,
  type CreateClientTimelineItemInput,
  type CreateTimelineTemplateItemInput,
  type DeleteClientTimelineItemInput,
  type DeleteTimelineTemplateItemInput,
  type RecalculateClientTimelineInput,
  type ReorderTimelineTemplateItemsInput,
  type UpdateClientTimelineItemInput,
  type UpdateTimelineTemplateItemInput,
} from "@/lib/timeline";
import { actionSuccess, toActionError, type ActionResult } from "@/server/dal/_auth";
import type { ClientTimelineItemDto, TimelineTemplateItemDto } from "@/server/dal/dto";
import {
  createClientTimelineItem,
  createTimelineTemplateItem,
  deleteClientTimelineItem,
  deleteTimelineTemplateItem,
  recalculateClientTimeline,
  reorderTimelineTemplateItems,
  updateClientTimelineItem,
  updateTimelineTemplateItem,
} from "@/server/dal/timeline";

export async function createTimelineTemplateItemAction(
  rawInput: CreateTimelineTemplateItemInput,
): Promise<ActionResult<TimelineTemplateItemDto>> {
  try {
    const parsed = createTimelineTemplateItemSchema.parse(rawInput);
    const created = await createTimelineTemplateItem(parsed);
    revalidatePath("/settings/timeline");
    return actionSuccess(created);
  } catch (error) {
    return toActionError(error, "timelineTemplate.create");
  }
}

export async function updateTimelineTemplateItemAction(
  rawInput: UpdateTimelineTemplateItemInput,
): Promise<ActionResult<TimelineTemplateItemDto>> {
  try {
    const parsed = updateTimelineTemplateItemSchema.parse(rawInput);
    const updated = await updateTimelineTemplateItem(parsed);
    revalidatePath("/settings/timeline");
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "timelineTemplate.update");
  }
}

export async function deleteTimelineTemplateItemAction(
  rawInput: DeleteTimelineTemplateItemInput,
): Promise<ActionResult<{ id: string }>> {
  try {
    const parsed = deleteTimelineTemplateItemSchema.parse(rawInput);
    const deleted = await deleteTimelineTemplateItem(parsed);
    revalidatePath("/settings/timeline");
    return actionSuccess(deleted);
  } catch (error) {
    return toActionError(error, "timelineTemplate.delete");
  }
}

export async function reorderTimelineTemplateItemsAction(
  rawInput: ReorderTimelineTemplateItemsInput,
): Promise<ActionResult<TimelineTemplateItemDto[]>> {
  try {
    const parsed = reorderTimelineTemplateItemsSchema.parse(rawInput);
    const reordered = await reorderTimelineTemplateItems(parsed);
    revalidatePath("/settings/timeline");
    return actionSuccess(reordered);
  } catch (error) {
    return toActionError(error, "timelineTemplate.reorder");
  }
}

export async function createClientTimelineItemAction(
  rawInput: CreateClientTimelineItemInput,
): Promise<ActionResult<ClientTimelineItemDto>> {
  try {
    const parsed = createClientTimelineItemSchema.parse(rawInput);
    const created = await createClientTimelineItem(parsed);
    revalidatePath(`/clients/${created.clientId}`);
    return actionSuccess(created);
  } catch (error) {
    return toActionError(error, "clientTimeline.create");
  }
}

export async function updateClientTimelineItemAction(
  rawInput: UpdateClientTimelineItemInput,
): Promise<ActionResult<ClientTimelineItemDto>> {
  try {
    const parsed = updateClientTimelineItemSchema.parse(rawInput);
    const updated = await updateClientTimelineItem(parsed);
    revalidatePath(`/clients/${updated.clientId}`);
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "clientTimeline.update");
  }
}

export async function deleteClientTimelineItemAction(
  rawInput: DeleteClientTimelineItemInput,
): Promise<ActionResult<{ id: string; clientId: string }>> {
  try {
    const parsed = deleteClientTimelineItemSchema.parse(rawInput);
    const deleted = await deleteClientTimelineItem(parsed);
    revalidatePath(`/clients/${deleted.clientId}`);
    return actionSuccess(deleted);
  } catch (error) {
    return toActionError(error, "clientTimeline.delete");
  }
}

export async function recalculateClientTimelineAction(
  rawInput: RecalculateClientTimelineInput,
): Promise<ActionResult<ClientTimelineItemDto[]>> {
  try {
    const parsed = recalculateClientTimelineSchema.parse(rawInput);
    const recalculated = await recalculateClientTimeline(parsed);
    revalidatePath(`/clients/${parsed.clientId}`);
    return actionSuccess(recalculated);
  } catch (error) {
    return toActionError(error, "clientTimeline.recalculate");
  }
}
