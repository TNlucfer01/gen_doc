import { ChecklistTemplateManager } from "@/components/settings/checklist-template-manager";
import { requireFounderSession } from "@/server/auth-session";
import { listChecklistTemplateItems } from "@/server/dal/checklist";
import { listTemplates } from "@/server/dal/templates";

export default async function SettingsChecklistPage() {
  await requireFounderSession();
  const [items, templates] = await Promise.all([
    listChecklistTemplateItems(),
    listTemplates(false),
  ]);

  return <ChecklistTemplateManager initialItems={items} templates={templates} />;
}
