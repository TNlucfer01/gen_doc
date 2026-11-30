import { Calendar, CheckCircle2, Download, FileText, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { PortalDocContent } from "@/components/portal/portal-doc-content";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TEMPLATE_KIND_LABELS } from "@/lib/templates";
import { formatIstDate, toIstDateInputString } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { PortalWorkspaceDto } from "@/server/dal/portal";

interface PortalHomeViewProps {
  workspace: PortalWorkspaceDto;
  isFounderPreview: boolean;
  todayIso: string;
}

export function PortalHomeView({ workspace, isFounderPreview, todayIso }: PortalHomeViewProps) {
  const { brand } = workspace;
  const previewSuffix = isFounderPreview ? "?preview=1" : "";
  const contactParts = [brand.contactEmail, brand.contactPhone, brand.address].filter(
    (part): part is string => Boolean(part && part.trim().length > 0),
  );

  const nextMilestoneIndex = workspace.timeline.findIndex((item) => item.date >= todayIso);

  return (
    <div className="min-h-screen overflow-x-hidden bg-zinc-50 text-zinc-900">
      {isFounderPreview ? (
        <div className="bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-950">
          Founder preview mode — clients must unlock this page with their 6-digit PIN.
        </div>
      ) : null}

      <header
        className="border-b border-zinc-200 bg-white"
        style={{ borderTopWidth: 4, borderTopColor: brand.brandColor }}
      >
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            {brand.logoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={brand.logoDataUrl}
                alt={`${brand.companyName} logo`}
                className="h-9 w-auto max-w-[150px] object-contain"
              />
            ) : (
              <span className="text-lg font-bold" style={{ color: brand.brandColor }}>
                {brand.companyName}
              </span>
            )}
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-zinc-900">{workspace.projectName}</p>
            <p className="text-xs text-zinc-500">{workspace.clientName}</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6">
        {workspace.introDocument ? (
          <Card>
            <CardContent className="pt-6">
              <PortalDocContent doc={workspace.introDocument.content} />
            </CardContent>
          </Card>
        ) : null}

        {workspace.pendingAgreement || workspace.bookingLink || workspace.acceptedAgreement ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Next steps</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {workspace.pendingAgreement ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3.5">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-blue-950">
                      {workspace.pendingAgreement.title} — Awaiting your acceptance
                    </p>
                    <p className="text-xs text-blue-800">
                      Review the scope and fees, then sign digitally in one click.
                    </p>
                  </div>
                  <Link
                    href={`/p/${workspace.token}/documents/${workspace.pendingAgreement.id}${previewSuffix}`}
                    className={cn(
                      buttonVariants({ variant: "default", size: "sm" }),
                      "min-h-11 px-4",
                    )}
                  >
                    Review & accept
                  </Link>
                </div>
              ) : workspace.acceptedAgreement ? (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
                  <span>
                    Agreement accepted by <strong>{workspace.acceptedAgreement.typedName}</strong>{" "}
                    on {formatIstDate(workspace.acceptedAgreement.acceptedAt)}.
                  </span>
                </div>
              ) : null}

              {workspace.bookingLink ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white p-3.5">
                  <div className="flex items-center gap-2.5 text-sm">
                    <Calendar className="size-4 text-zinc-500" />
                    <span>Schedule or manage your strategy call</span>
                  </div>
                  <a
                    href={workspace.bookingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "min-h-11 px-4",
                    )}
                  >
                    Open booking page
                  </a>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {workspace.timeline.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Project timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="relative space-y-4 border-l border-zinc-200 pl-5">
                {workspace.timeline.map((item, idx) => {
                  const isPast = item.date < todayIso;
                  const isNext = idx === nextMilestoneIndex;
                  return (
                    <li key={item.id} className="relative">
                      <span
                        className={cn(
                          "absolute -left-[25px] top-1.5 size-2.5 rounded-full border",
                          isNext
                            ? "border-blue-600 bg-blue-600 ring-4 ring-blue-100"
                            : isPast
                              ? "border-emerald-600 bg-emerald-600"
                              : "border-zinc-300 bg-white",
                        )}
                      />
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span
                          className={cn(
                            "text-sm font-medium",
                            isPast ? "text-zinc-500 line-through" : "text-zinc-900",
                          )}
                        >
                          {item.label}
                        </span>
                        <span className="text-xs text-zinc-500">{formatIstDate(item.date)}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Documents</CardTitle>
          </CardHeader>
          <CardContent>
            {workspace.documents.length === 0 ? (
              <p className="py-4 text-sm text-zinc-500">Your documents will appear here soon.</p>
            ) : (
              <ul className="divide-y divide-zinc-200">
                {workspace.documents.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <FileText className="size-4 shrink-0 text-zinc-400" />
                        <Link
                          href={`/p/${workspace.token}/documents/${doc.id}${previewSuffix}`}
                          className="font-medium text-zinc-900 hover:underline"
                        >
                          {doc.title}
                        </Link>
                        <Badge variant="secondary">{TEMPLATE_KIND_LABELS[doc.kind]}</Badge>
                        {doc.kind === "agreement" && doc.acceptance ? (
                          <Badge
                            variant="outline"
                            className="border-emerald-200 bg-emerald-50 text-xs text-emerald-800"
                          >
                            Accepted
                          </Badge>
                        ) : null}
                      </div>
                      <p className="pl-6 text-xs text-zinc-500">
                        Updated {formatIstDate(doc.updatedAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/p/${workspace.token}/documents/${doc.id}${previewSuffix}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "min-h-11 px-4",
                        )}
                      >
                        Open
                      </Link>
                      <a
                        href={`/p/${workspace.token}/documents/${doc.id}/pdf${previewSuffix}`}
                        download
                        className={cn(
                          buttonVariants({ variant: "ghost", size: "sm" }),
                          "min-h-11 px-4",
                        )}
                      >
                        <Download className="size-3.5" />
                        PDF
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </main>

      <footer className="mt-10 border-t border-zinc-200 bg-white">
        <div className="mx-auto max-w-3xl space-y-2 px-4 py-6 text-xs text-zinc-600 sm:px-6">
          {contactParts.length > 0 ? (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-zinc-800">
              {brand.contactEmail ? (
                <a href={`mailto:${brand.contactEmail}`} className="underline hover:text-zinc-950">
                  {brand.contactEmail}
                </a>
              ) : null}
              {brand.contactEmail && brand.contactPhone ? <span aria-hidden="true">·</span> : null}
              {brand.contactPhone ? (
                <a href={`tel:${brand.contactPhone}`} className="underline hover:text-zinc-950">
                  {brand.contactPhone}
                </a>
              ) : null}
              {(brand.contactEmail || brand.contactPhone) && brand.address ? (
                <span aria-hidden="true">·</span>
              ) : null}
              {brand.address ? <span>{brand.address}</span> : null}
            </p>
          ) : null}
          <p className="flex items-start gap-1.5">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-zinc-400" />
            <span>
              Private client portal protected by your access PIN. Do not share this link outside
              your project team; please never share passwords directly via unencrypted chat.
            </span>
          </p>
        </div>
      </footer>
    </div>
  );
}

export function getPortalTodayIst(): string {
  return toIstDateInputString(new Date());
}
