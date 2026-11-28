import "server-only";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/app-schema";
import { DEFAULT_BRAND_COLOR, validateLogoDataUrl, type SettingsInput } from "@/lib/branding";
import { DalError, requireDalFounderSession } from "./_auth";
import { logActivity } from "./activity";
import { toSettingsDto, type SettingsDto } from "./dto";

const DEFAULT_SETTINGS_DTO: SettingsDto = {
  id: "default",
  companyName: "Your Company",
  logoDataUrl: null,
  brandColor: DEFAULT_BRAND_COLOR,
  contactEmail: null,
  contactPhone: null,
  address: null,
  defaultBookingUrl: null,
  updatedAt: new Date(0).toISOString(),
};

export async function getSettings(): Promise<SettingsDto> {
  await requireDalFounderSession();

  const [row] = await db.select().from(settings).limit(1);
  if (!row) {
    const [created] = await db
      .insert(settings)
      .values({
        companyName: DEFAULT_SETTINGS_DTO.companyName,
        brandColor: DEFAULT_SETTINGS_DTO.brandColor,
      })
      .returning();
    return created ? toSettingsDto(created) : DEFAULT_SETTINGS_DTO;
  }

  return toSettingsDto(row);
}

export async function updateSettings(input: SettingsInput): Promise<SettingsDto> {
  const session = await requireDalFounderSession();

  const logoResult = validateLogoDataUrl(input.logoDataUrl ?? null);
  if (!logoResult.ok) {
    throw new DalError("VALIDATION", logoResult.message, {
      logoDataUrl: [logoResult.message],
    });
  }

  const [existing] = await db.select().from(settings).limit(1);

  const values = {
    companyName: input.companyName,
    brandColor: input.brandColor,
    logoDataUrl: logoResult.value,
    contactEmail: input.contactEmail,
    contactPhone: input.contactPhone,
    address: input.address,
    defaultBookingUrl: input.defaultBookingUrl,
  };

  const [saved] = existing
    ? await db.update(settings).set(values).where(eq(settings.id, existing.id)).returning()
    : await db.insert(settings).values(values).returning();

  if (!saved) {
    throw new DalError("CONFLICT", "Failed to save settings.");
  }

  await logActivity({
    actorType: "user",
    actorUserId: session.user.id,
    action: "settings.updated",
    targetType: "settings",
    targetId: saved.id,
  });

  return toSettingsDto(saved);
}
