import { NewClientForm } from "@/components/clients/new-client-form";
import { toIstDateInputString, toIstDateTimeLocalInputString } from "@/lib/time";
import { requireFounderSession } from "@/server/auth-session";
import { listFields } from "@/server/dal/fields";
import { getSettings } from "@/server/dal/settings";

export default async function NewClientPage() {
  await requireFounderSession();
  const [fields, currentSettings] = await Promise.all([listFields(false), getSettings()]);
  const now = new Date();

  return (
    <NewClientForm
      fields={fields}
      defaultBookingUrl={currentSettings.defaultBookingUrl}
      defaultSaidYesAt={toIstDateTimeLocalInputString(now)}
      defaultStartDate={toIstDateInputString(now)}
    />
  );
}
