import { FieldsManager } from "@/components/settings/fields-manager";
import { requireFounderSession } from "@/server/auth-session";
import { listFields } from "@/server/dal/fields";

export default async function SettingsFieldsPage() {
  await requireFounderSession();
  const fields = await listFields(true);

  return <FieldsManager initialFields={fields} />;
}
