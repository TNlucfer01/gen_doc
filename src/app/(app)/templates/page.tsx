import { TemplateList } from "@/components/templates/template-list";
import { requireFounderSession } from "@/server/auth-session";
import { listTemplates } from "@/server/dal/templates";

export default async function TemplatesPage() {
  await requireFounderSession();
  const templates = await listTemplates(true);

  return <TemplateList initialTemplates={templates} />;
}
