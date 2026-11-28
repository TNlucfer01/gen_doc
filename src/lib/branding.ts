import { z } from "zod";

export const MAX_LOGO_BYTES = 200 * 1024;
export const DEFAULT_BRAND_COLOR = "#2563eb";
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export function parseHexRgb(hex: string): [number, number, number] | null {
  if (!HEX_COLOR_REGEX.test(hex)) {
    return null;
  }
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return [r, g, b];
}

function srgbToLinear(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

/**
 * Computes WCAG 2.2 contrast ratio of `hex` text against white (`#ffffff`).
 */
export function getContrastRatioOnWhite(hex: string): number | null {
  const rgb = parseHexRgb(hex);
  if (!rgb) {
    return null;
  }
  const [r, g, b] = rgb;
  const luminance = 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
  return (1 + 0.05) / (luminance + 0.05);
}

export function isLowContrastOnWhite(hex: string): boolean {
  const ratio = getContrastRatioOnWhite(hex);
  if (ratio === null) {
    return false;
  }
  return ratio < 4.5;
}

export function sniffImageMimeFromBytes(bytes: Uint8Array): "image/png" | "image/jpeg" | null {
  // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // JPEG magic bytes: FF D8 FF
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  return null;
}

function decodeBase64ToBytes(base64: string): Uint8Array | null {
  try {
    if (typeof Buffer !== "undefined") {
      return Uint8Array.from(Buffer.from(base64, "base64"));
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export function validateLogoDataUrl(
  dataUrl: string | null | undefined,
): { ok: true; value: string | null } | { ok: false; message: string } {
  if (!dataUrl) {
    return { ok: true, value: null };
  }

  const match = /^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) {
    return { ok: false, message: "Logo must be a PNG or JPG image." };
  }

  const declaredMime = match[1];
  const base64Body = match[2];
  if (!base64Body) {
    return { ok: false, message: "Logo image data is empty." };
  }

  const bytes = decodeBase64ToBytes(base64Body);
  if (!bytes || bytes.length === 0) {
    return { ok: false, message: "Could not read logo image." };
  }

  if (bytes.length > MAX_LOGO_BYTES) {
    return { ok: false, message: "Logo must be 200 KB or smaller." };
  }

  const detectedMime = sniffImageMimeFromBytes(bytes);
  if (!detectedMime || detectedMime !== declaredMime) {
    return {
      ok: false,
      message: "Logo file contents must be a valid PNG or JPG image (SVG is not allowed).",
    };
  }

  return { ok: true, value: `data:${detectedMime};base64,${base64Body}` };
}

const optionalTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null));

export const settingsInputSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required.").max(120),
  brandColor: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, "Brand colour must be a 6-digit hex code like #2563eb."),
  logoDataUrl: z
    .string()
    .nullable()
    .optional()
    .superRefine((val, ctx) => {
      const check = validateLogoDataUrl(val);
      if (!check.ok) {
        ctx.addIssue({
          code: "custom",
          message: check.message,
        });
      }
    }),
  contactEmail: optionalTrimmedString(160).refine(
    (val) => val === null || z.string().email().safeParse(val).success,
    "Enter a valid contact email.",
  ),
  contactPhone: optionalTrimmedString(40),
  address: optionalTrimmedString(400),
  defaultBookingUrl: optionalTrimmedString(500).refine(
    (val) => val === null || (z.string().url().safeParse(val).success && /^https?:\/\//i.test(val)),
    "Booking URL must start with http:// or https://.",
  ),
});

export type SettingsInput = z.infer<typeof settingsInputSchema>;
