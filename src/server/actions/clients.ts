"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createClientInputSchema, resolveAppBaseUrl, type CreateClientInput } from "@/lib/clients";
import { actionSuccess, toActionError, type ActionResult } from "@/server/dal/_auth";
import { createClient, type CreateClientResult } from "@/server/dal/clients";

export async function createClientAction(
  rawInput: CreateClientInput,
): Promise<ActionResult<CreateClientResult>> {
  try {
    const parsed = createClientInputSchema.parse(rawInput);
    const requestHeaders = await headers();
    const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
    const proto = requestHeaders.get("x-forwarded-proto") ?? "https";
    const requestOrigin = host ? `${proto}://${host}` : null;
    const baseUrl = resolveAppBaseUrl(requestOrigin);

    const created = await createClient(parsed, baseUrl);
    revalidatePath("/");
    revalidatePath("/clients");
    return actionSuccess(created);
  } catch (error) {
    return toActionError(error, "clients.create");
  }
}
