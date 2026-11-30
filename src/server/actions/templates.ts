"use server";

import { revalidatePath } from "next/cache";
import {
  archiveTemplateSchema,
  createTemplateSchema,
  duplicateTemplateSchema,
  reorderTemplatesSchema,
  updateTemplateSchema,
  type ArchiveTemplateInput,
  type CreateTemplateInput,
  type DuplicateTemplateInput,
  type ReorderTemplatesInput,
  type UpdateTemplateInput,
} from "@/lib/templates";
import { actionSuccess, toActionError, type ActionResult } from "@/server/dal/_auth";
import type { TemplateDto } from "@/server/dal/dto";
import {
  archiveTemplate,
  createTemplate,
  duplicateTemplate,
  reorderTemplates,
  updateTemplate,
} from "@/server/dal/templates";

function revalidateTemplateRoutes(templateId?: string) {
  revalidatePath("/templates");
  if (templateId) {
    revalidatePath(`/templates/${templateId}`);
  }
  revalidatePath("/clients/new");
}

export async function createTemplateAction(
  rawInput: CreateTemplateInput,
): Promise<ActionResult<TemplateDto>> {
  try {
    const parsed = createTemplateSchema.parse(rawInput);
    const created = await createTemplate(parsed);
    revalidateTemplateRoutes(created.id);
    return actionSuccess(created);
  } catch (error) {
    return toActionError(error, "templates.create");
  }
}

export async function updateTemplateAction(
  rawInput: UpdateTemplateInput,
): Promise<ActionResult<TemplateDto>> {
  try {
    const parsed = updateTemplateSchema.parse(rawInput);
    const updated = await updateTemplate(parsed);
    revalidateTemplateRoutes(updated.id);
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "templates.update");
  }
}

export async function duplicateTemplateAction(
  rawInput: DuplicateTemplateInput,
): Promise<ActionResult<TemplateDto>> {
  try {
    const parsed = duplicateTemplateSchema.parse(rawInput);
    const created = await duplicateTemplate(parsed);
    revalidateTemplateRoutes(created.id);
    return actionSuccess(created);
  } catch (error) {
    return toActionError(error, "templates.duplicate");
  }
}

export async function archiveTemplateAction(
  rawInput: ArchiveTemplateInput,
): Promise<ActionResult<TemplateDto>> {
  try {
    const parsed = archiveTemplateSchema.parse(rawInput);
    const updated = await archiveTemplate(parsed);
    revalidateTemplateRoutes(updated.id);
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "templates.archive");
  }
}

export async function reorderTemplatesAction(
  rawInput: ReorderTemplatesInput,
): Promise<ActionResult<TemplateDto[]>> {
  try {
    const parsed = reorderTemplatesSchema.parse(rawInput);
    const updated = await reorderTemplates(parsed);
    revalidateTemplateRoutes();
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "templates.reorder");
  }
}
