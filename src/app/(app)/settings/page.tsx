import { BrandingForm } from "@/components/settings/branding-form";
import { getSettings } from "@/server/dal/settings";

export default async function SettingsPage() {
  const currentSettings = await getSettings();

  return <BrandingForm initialSettings={currentSettings} />;
}
