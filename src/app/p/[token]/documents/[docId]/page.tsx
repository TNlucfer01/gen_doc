import { ArrowLeft, CheckCircle2, Download } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AgreementAcceptForm } from "@/components/portal/agreement-accept-form";
import { PortalDocContent } from "@/components/portal/portal-doc-content";
import { PortalPinScreen } from "@/components/portal/portal-pin-screen";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PORTAL_SESSION_COOKIE_NAME, verifyPortalSessionCookieValue } from "@/lib/portal-cookie";
import { TEMPLATE_KIND_LABELS } from "@/lib/templates";
import { formatIstDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { getFounderSession } from "@/server/auth-session";
import { getPortalGateByToken, loadPortalDocument } from "@/server/dal/portal";

interface PortalDocumentPageProps {
  params: Promise<{ token: string; docId: string }>;
  searchParams: Promise<{ preview?: string }>;
}

export default async function PortalDocumentPage({
  params,
  searchParams,
}: PortalDocumentPageProps) {
  const { token, docId } = await params;
  const query = await searchParams;

  const gate = await getPortalGateByToken(token);
  if (!gate) {
    notFound();
  }

  const wantsPreview = query.preview === "1";
  const founderSession = wantsPreview ? await getFounderSession() : null;
  const isFounderPreview = Boolean(wantsPreview && founderSession);

  if (!isFounderPreview) {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(PORTAL_SESSION_COOKIE_NAME)?.value;
    const isAuthorized = verifyPortalSessionCookieValue(rawCookie, gate.clientId, gate.token);

    if (!isAuthorized) {
      return (
        <PortalPinScreen
          token={gate.token}
          companyName={gate.brand.companyName}
          logoDataUrl={gate.brand.logoDataUrl}
          brandColor={gate.brand.brandColor}
          projectName={gate.projectName}
          initialLockedMinutes={gate.pinLockedMinutesLeft}
        />
      );
    }
  }

  const loaded = await loadPortalDocument(gate.token, docId);
  if (!loaded) {
    notFound();
  }

  const previewSuffix = isFounderPreview ? "?preview=1" : "";

  return (
    <div className="min-h-screen overflow-x-hidden bg-zinc-50 text-zinc-900">
      <header
        className="border-b border-zinc-200 bg-white"
        style={{ borderTopWidth: 4, borderTopColor: loaded.brand.brandColor }}
      >
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link
            href={`/p/${gate.token}${previewSuffix}`}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "min-h-11 px-4")}
          >
            <ArrowLeft className="size-3.5" />
            Back to portal
          </Link>

          <a
            href={`/p/${gate.token}/documents/${loaded.document.id}/pdf${previewSuffix}`}
            download
            className={cn(buttonVariants({ variant: "default", size: "sm" }), "min-h-11 px-4")}
          >
            <Download className="size-3.5" />
            Download PDF
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6 sm:px-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-zinc-900 sm:text-2xl">{loaded.document.title}</h1>
            <Badge variant="secondary">{TEMPLATE_KIND_LABELS[loaded.document.kind]}</Badge>
          </div>
          <p className="text-xs text-zinc-500">
            {loaded.projectName} · Updated {formatIstDateTime(loaded.document.updatedAt)}
          </p>
        </div>

        {loaded.document.acceptance ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" />
            <div>
              <p className="font-semibold">Accepted by {loaded.document.acceptance.typedName}</p>
              <p className="text-xs text-emerald-800">
                Recorded on {formatIstDateTime(loaded.document.acceptance.acceptedAt)}
                {loaded.document.acceptance.ip ? ` · IP ${loaded.document.acceptance.ip}` : ""}
              </p>
            </div>
          </div>
        ) : null}

        <Card>
          <CardContent className="pt-6">
            <PortalDocContent doc={loaded.document.content} />
          </CardContent>
        </Card>

        {loaded.document.kind === "agreement" && !loaded.document.acceptance ? (
          isFounderPreview ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Founder preview: the client acceptance signature form appears here when the client
              signs in with their portal PIN.
            </div>
          ) : (
            <AgreementAcceptForm
              token={gate.token}
              documentId={loaded.document.id}
              documentUpdatedAt={loaded.document.updatedAt}
              brandColor={loaded.brand.brandColor}
            />
          )
        ) : null}
      </main>
    </div>
  );
}
