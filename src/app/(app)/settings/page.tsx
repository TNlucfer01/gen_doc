import { BrandingForm } from "@/components/settings/branding-form";
import { requireFounderSession } from "@/server/auth-session";
import { getSettings } from "@/server/dal/settings";

export default async function SettingsPage() {
  await requireFounderSession();
  const currentSettings = await getSettings();

  return <BrandingForm initialSettings={currentSettings} />;
}
