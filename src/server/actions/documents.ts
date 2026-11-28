"use server";

import { revalidatePath } from "next/cache";
import {
  createDocumentFromTemplateSchema,
  deleteClientDocumentSchema,
  toggleDocumentPortalVisibilitySchema,
  updateClientDocumentSchema,
  type CreateDocumentFromTemplateInput,
  type DeleteClientDocumentInput,
  type ToggleDocumentPortalVisibilityInput,
  type UpdateClientDocumentInput,
} from "@/lib/documents";
import { actionSuccess, toActionError, type ActionResult } from "@/server/dal/_auth";
import {
  createDocumentFromTemplate,
  deleteClientDocument,
  toggleDocumentPortalVisibility,
  updateClientDocument,
  type ClientDocumentSummaryDto,
} from "@/server/dal/documents";

function revalidateDocumentPaths(clientId: string, documentId?: string) {
  revalidatePath(`/clients/${clientId}`);
  if (documentId) {
    revalidatePath(`/clients/${clientId}/documents/${documentId}`);
  }
}

export async function createDocumentFromTemplateAction(
  rawInput: CreateDocumentFromTemplateInput,
): Promise<ActionResult<ClientDocumentSummaryDto>> {
  try {
    const parsed = createDocumentFromTemplateSchema.parse(rawInput);
    const created = await createDocumentFromTemplate(parsed);
    revalidateDocumentPaths(created.clientId, created.id);
    return actionSuccess(created);
  } catch (error) {
    return toActionError(error, "documents.create");
  }
}

export async function updateClientDocumentAction(
  rawInput: UpdateClientDocumentInput,
): Promise<ActionResult<ClientDocumentSummaryDto>> {
  try {
    const parsed = updateClientDocumentSchema.parse(rawInput);
    const updated = await updateClientDocument(parsed);
    revalidateDocumentPaths(updated.clientId, updated.id);
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "documents.update");
  }
}

export async function toggleDocumentPortalVisibilityAction(
  rawInput: ToggleDocumentPortalVisibilityInput,
): Promise<ActionResult<ClientDocumentSummaryDto>> {
  try {
    const parsed = toggleDocumentPortalVisibilitySchema.parse(rawInput);
    const updated = await toggleDocumentPortalVisibility(parsed);
    revalidateDocumentPaths(updated.clientId, updated.id);
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "documents.togglePortalVisibility");
  }
}

export async function deleteClientDocumentAction(
  rawInput: DeleteClientDocumentInput,
): Promise<ActionResult<{ id: string; clientId: string }>> {
  try {
    const parsed = deleteClientDocumentSchema.parse(rawInput);
    const deleted = await deleteClientDocument(parsed);
    revalidateDocumentPaths(deleted.clientId);
    return actionSuccess(deleted);
  } catch (error) {
    return toActionError(error, "documents.delete");
  }
}
