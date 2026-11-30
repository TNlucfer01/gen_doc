import { describe, expect, it } from "vitest";
import {
  MAX_LOGO_BYTES,
  getContrastRatioOnWhite,
  isLowContrastOnWhite,
  settingsInputSchema,
  sniffImageMimeFromBytes,
  validateLogoDataUrl,
} from "@/lib/branding";

describe("branding validation (F-11)", () => {
  it("accepts a valid small PNG logo and rejects a 1 MB PNG (TC-F11-02)", () => {
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const validDataUrl = `data:image/png;base64,${validPng.toString("base64")}`;
    expect(validateLogoDataUrl(validDataUrl)).toEqual({
      ok: true,
      value: validDataUrl,
    });

    const tooLargePng = Buffer.alloc(1024 * 1024);
    validPng.copy(tooLargePng, 0);
    const largeDataUrl = `data:image/png;base64,${tooLargePng.toString("base64")}`;
    const result = validateLogoDataUrl(largeDataUrl);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain("200 KB");
    }
    expect(MAX_LOGO_BYTES).toBe(204_800);
  });

  it("rejects SVG or spoofed MIME bytes", () => {
    const svgBytes = Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    expect(sniffImageMimeFromBytes(svgBytes)).toBeNull();
    const spoofed = `data:image/png;base64,${svgBytes.toString("base64")}`;
    expect(validateLogoDataUrl(spoofed).ok).toBe(false);
  });

  it("flags low-contrast colours on white below 4.5:1 (TC-F11-03)", () => {
    expect(isLowContrastOnWhite("#facc15")).toBe(true);
    expect(isLowContrastOnWhite("#93c5fd")).toBe(true);
    expect(getContrastRatioOnWhite("#2563eb")).toBeGreaterThanOrEqual(4.5);
    expect(isLowContrastOnWhite("#2563eb")).toBe(false);
    expect(isLowContrastOnWhite("#1d4ed8")).toBe(false);
  });

  it("validates settingsInputSchema cleanly", () => {
    const ok = settingsInputSchema.safeParse({
      companyName: "Studio Beta",
      brandColor: "#1d4ed8",
      logoDataUrl: null,
      contactEmail: "hello@studiobeta.in",
      contactPhone: "+91 98765 00000",
      address: "Bengaluru",
      defaultBookingUrl: "https://calendar.app.google/abc123",
    });
    expect(ok.success).toBe(true);
  });
});
