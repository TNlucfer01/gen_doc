import type { NextRequest } from "next/server";
import { getFounderSession } from "@/server/auth-session";
import { logActivity } from "@/server/dal/activity";
import { getClientDocumentWorkspace } from "@/server/dal/documents";
import {
  buildDocumentExportOptions,
  renderClientDocumentDocx,
} from "@/server/export/document-export";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getFounderSession();
  if (!session) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Founder sign-in required." } },
      { status: 401 },
    );
  }

  const { id } = await params;
  const workspace = await getClientDocumentWorkspace(id);
  if (!workspace) {
    return Response.json(
      { error: { code: "NOT_FOUND", message: "Document not found." } },
      { status: 404 },
    );
  }

  const options = buildDocumentExportOptions({
    document: workspace.document,
    client: workspace.client,
    settings: workspace.settings,
  });

  const { buffer, filename } = await renderClientDocumentDocx(workspace.document.content, options);

  await logActivity({
    clientId: workspace.client.id,
    actorType: "user",
    actorUserId: session.user.id,
    action: "document.exported",
    targetType: "client_document",
    targetId: workspace.document.id,
    meta: { format: "docx", title: workspace.document.title },
  });

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
