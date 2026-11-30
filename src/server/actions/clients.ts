"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import {
  createClientInputSchema,
  deleteClientSchema,
  refillClientMarkersSchema,
  resetClientPortalPinSchema,
  resolveAppBaseUrl,
  toggleClientPortalSchema,
  updateClientFieldsSchema,
  updateClientStatusSchema,
  type CreateClientInput,
  type DeleteClientInput,
  type RefillClientMarkersInput,
  type ResetClientPortalPinInput,
  type ToggleClientPortalInput,
  type UpdateClientFieldsInput,
  type UpdateClientStatusInput,
} from "@/lib/clients";
import { actionSuccess, toActionError, type ActionResult } from "@/server/dal/_auth";
import {
  createClient,
  deleteClient,
  refillClientMissingMarkers,
  resetClientPortalPin,
  toggleClientPortal,
  updateClientFields,
  updateClientStatus,
  type CreateClientResult,
} from "@/server/dal/clients";
import type { ClientDetailDto } from "@/server/dal/dto";

async function resolveOriginFromHeaders(): Promise<string> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const proto = requestHeaders.get("x-forwarded-proto") ?? "https";
  const requestOrigin = host ? `${proto}://${host}` : null;
  return resolveAppBaseUrl(requestOrigin);
}

function revalidateClientRoutes(clientId?: string) {
  revalidatePath("/");
  revalidatePath("/clients");
  if (clientId) {
    revalidatePath(`/clients/${clientId}`);
  }
}

export async function createClientAction(
  rawInput: CreateClientInput,
): Promise<ActionResult<CreateClientResult>> {
  try {
    const parsed = createClientInputSchema.parse(rawInput);
    const baseUrl = await resolveOriginFromHeaders();
    const created = await createClient(parsed, baseUrl);
    revalidateClientRoutes(created.client.id);
    return actionSuccess(created);
  } catch (error) {
    return toActionError(error, "clients.create");
  }
}

export async function updateClientFieldsAction(
  rawInput: UpdateClientFieldsInput,
): Promise<ActionResult<{ client: ClientDetailDto; refilledDocumentsCount: number }>> {
  try {
    const parsed = updateClientFieldsSchema.parse(rawInput);
    const baseUrl = await resolveOriginFromHeaders();
    const updated = await updateClientFields(parsed, baseUrl);
    revalidateClientRoutes(parsed.id);
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "clients.updateFields");
  }
}

export async function refillClientMarkersAction(
  rawInput: RefillClientMarkersInput,
): Promise<ActionResult<{ refilledDocumentsCount: number }>> {
  try {
    const parsed = refillClientMarkersSchema.parse(rawInput);
    const result = await refillClientMissingMarkers(parsed.id);
    revalidateClientRoutes(parsed.id);
    return actionSuccess(result);
  } catch (error) {
    return toActionError(error, "clients.refillMarkers");
  }
}

export async function updateClientStatusAction(
  rawInput: UpdateClientStatusInput,
): Promise<ActionResult<ClientDetailDto>> {
  try {
    const parsed = updateClientStatusSchema.parse(rawInput);
    const updated = await updateClientStatus(parsed);
    revalidateClientRoutes(parsed.id);
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "clients.updateStatus");
  }
}

export async function deleteClientAction(
  rawInput: DeleteClientInput,
): Promise<ActionResult<{ id: string }>> {
  try {
    const parsed = deleteClientSchema.parse(rawInput);
    const result = await deleteClient(parsed);
    revalidateClientRoutes(parsed.id);
    return actionSuccess(result);
  } catch (error) {
    return toActionError(error, "clients.delete");
  }
}

export async function toggleClientPortalAction(
  rawInput: ToggleClientPortalInput,
): Promise<ActionResult<ClientDetailDto>> {
  try {
    const parsed = toggleClientPortalSchema.parse(rawInput);
    const updated = await toggleClientPortal(parsed);
    revalidateClientRoutes(parsed.id);
    revalidatePath(`/p/${updated.portalToken}`);
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "clients.togglePortal");
  }
}

export async function resetClientPortalPinAction(
  rawInput: ResetClientPortalPinInput,
): Promise<ActionResult<{ client: ClientDetailDto; portalPin: string }>> {
  try {
    const parsed = resetClientPortalPinSchema.parse(rawInput);
    const result = await resetClientPortalPin(parsed);
    revalidateClientRoutes(parsed.id);
    revalidatePath(`/p/${result.client.portalToken}`);
    return actionSuccess(result);
  } catch (error) {
    return toActionError(error, "clients.resetPortalPin");
  }
}
