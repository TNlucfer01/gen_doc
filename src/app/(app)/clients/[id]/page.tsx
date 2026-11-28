import { notFound } from "next/navigation";
import { ClientWorkspace } from "@/components/clients/client-workspace";
import { resolveAppBaseUrl } from "@/lib/clients";
import { requireFounderSession } from "@/server/auth-session";
import { listClientActivity } from "@/server/dal/activity";
import { getClientById, listClientChecklist, listClientTimeline } from "@/server/dal/clients";
import { listClientDocuments } from "@/server/dal/documents";
import { listFields } from "@/server/dal/fields";
import { listTemplates } from "@/server/dal/templates";

interface ClientPageProps {
  params: Promise<{ id: string }>;
}

export default async function ClientPage({ params }: ClientPageProps) {
  await requireFounderSession();
  const { id } = await params;

  const clientData = await getClientById(id);
  if (!clientData) {
    notFound();
  }

  const [documents, fields, timelineItems, checklistItems, activityLogs, activeTemplates] =
    await Promise.all([
      listClientDocuments(clientData.id),
      listFields(true),
      listClientTimeline(clientData.id),
      listClientChecklist(clientData.id),
      listClientActivity(clientData.id, 30),
      listTemplates(false),
    ]);

  const portalUrl = `${resolveAppBaseUrl()}/p/${clientData.portalToken}`;

  return (
    <ClientWorkspace
      initialClient={clientData}
      initialDocuments={documents}
      fields={fields}
      templates={activeTemplates}
      timelineItems={timelineItems}
      checklistItems={checklistItems}
      activityLogs={activityLogs}
      portalUrl={portalUrl}
      initialNowIso={new Date().toISOString()}
    />
  );
}
