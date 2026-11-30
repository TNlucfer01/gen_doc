"use server";

import { revalidatePath } from "next/cache";
import {
  archiveFieldSchema,
  createFieldSchema,
  reorderFieldsSchema,
  updateFieldSchema,
  type ArchiveFieldInput,
  type CreateFieldInput,
  type ReorderFieldsInput,
  type UpdateFieldInput,
} from "@/lib/fields";
import { actionSuccess, toActionError, type ActionResult } from "@/server/dal/_auth";
import type { FieldDefinitionDto } from "@/server/dal/dto";
import { archiveField, createField, reorderFields, updateField } from "@/server/dal/fields";

function revalidateFieldRoutes() {
  revalidatePath("/settings/fields");
  revalidatePath("/templates");
  revalidatePath("/clients/new");
}

export async function createFieldAction(
  rawInput: CreateFieldInput,
): Promise<ActionResult<FieldDefinitionDto>> {
  try {
    const parsed = createFieldSchema.parse(rawInput);
    const created = await createField(parsed);
    revalidateFieldRoutes();
    return actionSuccess(created);
  } catch (error) {
    return toActionError(error, "fields.create");
  }
}

export async function updateFieldAction(
  rawInput: UpdateFieldInput,
): Promise<ActionResult<FieldDefinitionDto>> {
  try {
    const parsed = updateFieldSchema.parse(rawInput);
    const updated = await updateField(parsed);
    revalidateFieldRoutes();
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "fields.update");
  }
}

export async function archiveFieldAction(
  rawInput: ArchiveFieldInput,
): Promise<ActionResult<FieldDefinitionDto>> {
  try {
    const parsed = archiveFieldSchema.parse(rawInput);
    const updated = await archiveField(parsed);
    revalidateFieldRoutes();
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "fields.archive");
  }
}

export async function reorderFieldsAction(
  rawInput: ReorderFieldsInput,
): Promise<ActionResult<FieldDefinitionDto[]>> {
  try {
    const parsed = reorderFieldsSchema.parse(rawInput);
    const updated = await reorderFields(parsed);
    revalidateFieldRoutes();
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "fields.reorder");
  }
}
