import { notFound } from "next/navigation";
import { DocumentEditorClient } from "@/components/clients/document-editor-client";
import { requireFounderSession } from "@/server/auth-session";
import { getClientDocumentWorkspace } from "@/server/dal/documents";

interface ClientDocumentPageProps {
  params: Promise<{ id: string; docId: string }>;
}

export default async function ClientDocumentPage({ params }: ClientDocumentPageProps) {
  await requireFounderSession();
  const { id, docId } = await params;

  const workspace = await getClientDocumentWorkspace(docId);
  if (!workspace || workspace.client.id !== id) {
    notFound();
  }

  return (
    <DocumentEditorClient
      initialDocument={workspace.document}
      client={{
        id: workspace.client.id,
        clientName: workspace.client.clientName,
        projectName: workspace.client.projectName,
      }}
    />
  );
}
