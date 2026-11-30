import { TimelineTemplateManager } from "@/components/settings/timeline-template-manager";
import { requireFounderSession } from "@/server/auth-session";
import { listTimelineTemplateItems } from "@/server/dal/timeline";

export default async function SettingsTimelinePage() {
  await requireFounderSession();
  const items = await listTimelineTemplateItems();

  return <TimelineTemplateManager initialItems={items} />;
}
