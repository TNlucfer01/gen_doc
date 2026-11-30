import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { PORTAL_SESSION_COOKIE_NAME, verifyPortalSessionCookieValue } from "@/lib/portal-cookie";
import { getFounderSession } from "@/server/auth-session";
import { logActivity } from "@/server/dal/activity";
import { getPortalGateByToken, loadPortalDocument } from "@/server/dal/portal";
import {
  buildDocumentExportOptions,
  renderClientDocumentPdf,
} from "@/server/export/document-export";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string; docId: string }> },
) {
  const { token, docId } = await params;

  const gate = await getPortalGateByToken(token);
  if (!gate) {
    return Response.json(
      { error: { code: "NOT_FOUND", message: "This link is not available." } },
      { status: 404 },
    );
  }

  const wantsPreview = request.nextUrl.searchParams.get("preview") === "1";
  const founderSession = wantsPreview ? await getFounderSession() : null;
  const isFounderPreview = Boolean(wantsPreview && founderSession);

  if (!isFounderPreview) {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(PORTAL_SESSION_COOKIE_NAME)?.value;
    const isAuthorized = verifyPortalSessionCookieValue(rawCookie, gate.clientId, gate.token);

    if (!isAuthorized) {
      return Response.json(
        { error: { code: "UNAUTHENTICATED", message: "Portal PIN verification required." } },
        { status: 401 },
      );
    }
  }

  const loaded = await loadPortalDocument(gate.token, docId);
  if (!loaded) {
    return Response.json(
      { error: { code: "NOT_FOUND", message: "Document not found." } },
      { status: 404 },
    );
  }

  const options = buildDocumentExportOptions({
    document: {
      title: loaded.document.title,
      acceptedAt: loaded.document.acceptance?.acceptedAt ?? null,
      acceptedByName: loaded.document.acceptance?.typedName ?? null,
      acceptedIp: loaded.document.acceptance?.ip ?? null,
    },
    client: {
      clientName: loaded.clientName,
      projectName: loaded.projectName,
    },
    settings: loaded.brand,
  });

  const { buffer, filename } = await renderClientDocumentPdf(loaded.document.content, options);

  await logActivity({
    clientId: loaded.clientId,
    actorType: isFounderPreview ? "user" : "client",
    actorUserId: isFounderPreview ? founderSession?.user.id : null,
    action: "document.exported",
    targetType: "client_document",
    targetId: loaded.document.id,
    meta: {
      format: "pdf",
      title: loaded.document.title,
      via: isFounderPreview ? "founder_preview" : "portal",
    },
  });

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
