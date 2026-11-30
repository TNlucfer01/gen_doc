import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface BrandHeaderPreviewProps {
  companyName: string;
  logoDataUrl: string | null;
  brandColor: string;
  contactEmail: string | null;
  contactPhone: string | null;
  address: string | null;
}

export function BrandHeaderPreview({
  companyName,
  logoDataUrl,
  brandColor,
  contactEmail,
  contactPhone,
  address,
}: BrandHeaderPreviewProps) {
  const displayName = companyName.trim() || "Your Company";
  const contactParts = [contactEmail, contactPhone, address].filter((part): part is string =>
    Boolean(part && part.trim().length > 0),
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            PDF header preview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            data-testid="pdf-header-preview"
            className="rounded-lg border border-zinc-200 bg-white p-5"
            style={{ borderTopWidth: 4, borderTopColor: brandColor }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                {logoDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoDataUrl}
                    alt={`${displayName} logo`}
                    className="h-10 w-auto max-w-[140px] object-contain"
                  />
                ) : (
                  <span className="text-lg font-bold tracking-tight" style={{ color: brandColor }}>
                    {displayName}
                  </span>
                )}
              </div>
              <div className="text-right text-xs text-zinc-600">
                <p className="font-medium text-zinc-900">{displayName}</p>
                {contactParts.length > 0 ? (
                  <p className="mt-0.5 whitespace-pre-line">{contactParts.join(" · ")}</p>
                ) : (
                  <p className="mt-0.5 text-zinc-400">Contact details appear here</p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Portal header preview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            data-testid="portal-header-preview"
            className="rounded-lg border border-zinc-200 bg-white p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {logoDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoDataUrl}
                    alt={`${displayName} portal logo`}
                    className="h-8 w-auto max-w-[120px] object-contain"
                  />
                ) : (
                  <span className="text-base font-bold" style={{ color: brandColor }}>
                    {displayName}
                  </span>
                )}
              </div>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                style={{ backgroundColor: brandColor }}
              >
                Client Portal
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
