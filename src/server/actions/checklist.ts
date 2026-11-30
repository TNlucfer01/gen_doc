"use server";

import { revalidatePath } from "next/cache";
import {
  createChecklistTemplateItemSchema,
  createClientChecklistItemSchema,
  deleteChecklistTemplateItemSchema,
  deleteClientChecklistItemSchema,
  reorderChecklistTemplateItemsSchema,
  toggleClientChecklistItemSchema,
  updateChecklistTemplateItemSchema,
  updateClientChecklistItemSchema,
  type CreateChecklistTemplateItemInput,
  type CreateClientChecklistItemInput,
  type DeleteChecklistTemplateItemInput,
  type DeleteClientChecklistItemInput,
  type ReorderChecklistTemplateItemsInput,
  type ToggleClientChecklistItemInput,
  type UpdateChecklistTemplateItemInput,
  type UpdateClientChecklistItemInput,
} from "@/lib/checklist";
import { actionSuccess, toActionError, type ActionResult } from "@/server/dal/_auth";
import {
  createChecklistTemplateItem,
  createClientChecklistItem,
  deleteChecklistTemplateItem,
  deleteClientChecklistItem,
  reorderChecklistTemplateItems,
  toggleClientChecklistItem,
  updateChecklistTemplateItem,
  updateClientChecklistItem,
} from "@/server/dal/checklist";
import type { ChecklistTemplateItemDto, ClientChecklistItemDto } from "@/server/dal/dto";

export async function createChecklistTemplateItemAction(
  rawInput: CreateChecklistTemplateItemInput,
): Promise<ActionResult<ChecklistTemplateItemDto>> {
  try {
    const parsed = createChecklistTemplateItemSchema.parse(rawInput);
    const created = await createChecklistTemplateItem(parsed);
    revalidatePath("/settings/checklist");
    return actionSuccess(created);
  } catch (error) {
    return toActionError(error, "checklistTemplate.create");
  }
}

export async function updateChecklistTemplateItemAction(
  rawInput: UpdateChecklistTemplateItemInput,
): Promise<ActionResult<ChecklistTemplateItemDto>> {
  try {
    const parsed = updateChecklistTemplateItemSchema.parse(rawInput);
    const updated = await updateChecklistTemplateItem(parsed);
    revalidatePath("/settings/checklist");
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "checklistTemplate.update");
  }
}

export async function deleteChecklistTemplateItemAction(
  rawInput: DeleteChecklistTemplateItemInput,
): Promise<ActionResult<{ id: string }>> {
  try {
    const parsed = deleteChecklistTemplateItemSchema.parse(rawInput);
    const deleted = await deleteChecklistTemplateItem(parsed);
    revalidatePath("/settings/checklist");
    return actionSuccess(deleted);
  } catch (error) {
    return toActionError(error, "checklistTemplate.delete");
  }
}

export async function reorderChecklistTemplateItemsAction(
  rawInput: ReorderChecklistTemplateItemsInput,
): Promise<ActionResult<ChecklistTemplateItemDto[]>> {
  try {
    const parsed = reorderChecklistTemplateItemsSchema.parse(rawInput);
    const items = await reorderChecklistTemplateItems(parsed);
    revalidatePath("/settings/checklist");
    return actionSuccess(items);
  } catch (error) {
    return toActionError(error, "checklistTemplate.reorder");
  }
}

export async function toggleClientChecklistItemAction(
  rawInput: ToggleClientChecklistItemInput,
): Promise<ActionResult<ClientChecklistItemDto>> {
  try {
    const parsed = toggleClientChecklistItemSchema.parse(rawInput);
    const updated = await toggleClientChecklistItem(parsed);
    revalidatePath(`/clients/${updated.clientId}`);
    revalidatePath("/");
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "clientChecklist.toggle");
  }
}

export async function createClientChecklistItemAction(
  rawInput: CreateClientChecklistItemInput,
): Promise<ActionResult<ClientChecklistItemDto>> {
  try {
    const parsed = createClientChecklistItemSchema.parse(rawInput);
    const created = await createClientChecklistItem(parsed);
    revalidatePath(`/clients/${created.clientId}`);
    revalidatePath("/");
    return actionSuccess(created);
  } catch (error) {
    return toActionError(error, "clientChecklist.create");
  }
}

export async function updateClientChecklistItemAction(
  rawInput: UpdateClientChecklistItemInput,
): Promise<ActionResult<ClientChecklistItemDto>> {
  try {
    const parsed = updateClientChecklistItemSchema.parse(rawInput);
    const updated = await updateClientChecklistItem(parsed);
    revalidatePath(`/clients/${updated.clientId}`);
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "clientChecklist.update");
  }
}

export async function deleteClientChecklistItemAction(
  rawInput: DeleteClientChecklistItemInput,
): Promise<ActionResult<{ id: string; clientId: string }>> {
  try {
    const parsed = deleteClientChecklistItemSchema.parse(rawInput);
    const deleted = await deleteClientChecklistItem(parsed);
    revalidatePath(`/clients/${deleted.clientId}`);
    revalidatePath("/");
    return actionSuccess(deleted);
  } catch (error) {
    return toActionError(error, "clientChecklist.delete");
  }
}
