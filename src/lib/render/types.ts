export interface DocumentExportBrand {
  companyName: string;
  logoDataUrl: string | null;
  brandColor: string;
  contactEmail: string | null;
  contactPhone: string | null;
  address: string | null;
}

export interface DocumentAcceptanceBlock {
  typedName: string;
  acceptedAtIso: string;
  ip: string | null;
}

export interface DocumentExportOptions {
  title: string;
  clientName: string;
  projectName?: string;
  brand: DocumentExportBrand;
  acceptance?: DocumentAcceptanceBlock | null;
}

function slugPart(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned.slice(0, 48) || fallback;
}

export function sanitizeExportFilename(
  clientName: string,
  docTitle: string,
  ext: "pdf" | "docx",
): string {
  const left = slugPart(clientName, "client");
  const right = slugPart(docTitle, "document");
  return `${left}-${right}.${ext}`;
}

export function formatContactFooterLine(brand: DocumentExportBrand): string {
  const parts = [brand.companyName, brand.contactEmail, brand.contactPhone, brand.address].filter(
    (part): part is string => Boolean(part && part.trim().length > 0),
  );
  return parts.join(" · ");
}

export function normalizeHexColor(rawColor: string, fallback = "#2563eb"): string {
  const match = /^#([0-9a-fA-F]{6})$/.exec(rawColor.trim());
  return match ? `#${match[1]!.toLowerCase()}` : fallback;
}
