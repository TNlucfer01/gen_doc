"use server";

import { revalidatePath } from "next/cache";
import { settingsInputSchema, type SettingsInput } from "@/lib/branding";
import { toActionError, actionSuccess, type ActionResult } from "@/server/dal/_auth";
import type { SettingsDto } from "@/server/dal/dto";
import { updateSettings } from "@/server/dal/settings";

export async function updateSettingsAction(
  rawInput: SettingsInput,
): Promise<ActionResult<SettingsDto>> {
  try {
    const parsed = settingsInputSchema.parse(rawInput);
    const updated = await updateSettings(parsed);
    revalidatePath("/settings");
    revalidatePath("/", "layout");
    return actionSuccess(updated);
  } catch (error) {
    return toActionError(error, "settings.update");
  }
}
