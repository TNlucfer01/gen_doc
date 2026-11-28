"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  HEX_COLOR_REGEX,
  MAX_LOGO_BYTES,
  getContrastRatioOnWhite,
  isLowContrastOnWhite,
  sniffImageMimeFromBytes,
} from "@/lib/branding";
import { updateSettingsAction } from "@/server/actions/settings";
import type { SettingsDto } from "@/server/dal/dto";
import { BrandHeaderPreview } from "./brand-header-preview";

interface BrandingFormProps {
  initialSettings: SettingsDto;
}

export function BrandingForm({ initialSettings }: BrandingFormProps) {
  const [companyName, setCompanyName] = useState(initialSettings.companyName);
  const [brandColor, setBrandColor] = useState(initialSettings.brandColor);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(initialSettings.logoDataUrl);
  const [contactEmail, setContactEmail] = useState(initialSettings.contactEmail ?? "");
  const [contactPhone, setContactPhone] = useState(initialSettings.contactPhone ?? "");
  const [address, setAddress] = useState(initialSettings.address ?? "");
  const [defaultBookingUrl, setDefaultBookingUrl] = useState(
    initialSettings.defaultBookingUrl ?? "",
  );
  const [logoError, setLogoError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const validHex = HEX_COLOR_REGEX.test(brandColor) ? brandColor : "#2563eb";
  const lowContrast = isLowContrastOnWhite(brandColor);
  const contrastRatio = getContrastRatioOnWhite(brandColor);

  async function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
    setLogoError(null);
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (file.size > MAX_LOGO_BYTES) {
      setLogoError("Logo must be 200 KB or smaller.");
      event.target.value = "";
      return;
    }

    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const mime = sniffImageMimeFromBytes(bytes);
    if (!mime) {
      setLogoError("Logo must be a valid PNG or JPG file.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(new Blob([bytes], { type: mime }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setFormError(null);
    setSaveMessage(null);

    try {
      const result = await updateSettingsAction({
        companyName,
        brandColor,
        logoDataUrl,
        contactEmail: contactEmail || null,
        contactPhone: contactPhone || null,
        address: address || null,
        defaultBookingUrl: defaultBookingUrl || null,
      });

      if (!result.ok) {
        const firstFieldError = Object.values(result.error.fieldErrors ?? {})[0]?.[0];
        setFormError(firstFieldError ?? result.error.message);
        return;
      }

      setCompanyName(result.data.companyName);
      setBrandColor(result.data.brandColor);
      setLogoDataUrl(result.data.logoDataUrl);
      setSaveMessage("Settings saved.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>Company &amp; branding</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="companyName">Company name</Label>
              <Input
                id="companyName"
                name="companyName"
                required
                value={companyName}
                onChange={(event) => setCompanyName(event.target.value)}
                placeholder="Your Company"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="brandColor">Brand colour (hex)</Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  aria-label="Pick brand colour"
                  value={validHex}
                  onChange={(event) => setBrandColor(event.target.value)}
                  className="h-9 w-12 cursor-pointer rounded border border-input bg-white p-1"
                />
                <Input
                  id="brandColor"
                  name="brandColor"
                  value={brandColor}
                  onChange={(event) => setBrandColor(event.target.value)}
                  placeholder="#2563eb"
                  className="max-w-40 font-mono"
                />
              </div>
              {lowContrast ? (
                <p
                  role="status"
                  className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
                >
                  Low contrast on white ({contrastRatio?.toFixed(2)}:1). Text in this colour may be
                  hard to read; WCAG AA recommends at least 4.5:1.
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="logoUpload">Logo (PNG or JPG, max 200 KB)</Label>
              <div className="flex flex-wrap items-center gap-3">
                <Input
                  id="logoUpload"
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleLogoChange}
                  className="max-w-xs"
                />
                {logoDataUrl ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setLogoDataUrl(null);
                      setLogoError(null);
                    }}
                  >
                    Remove logo
                  </Button>
                ) : null}
              </div>
              {logoError ? (
                <p role="alert" className="text-xs text-red-600">
                  {logoError}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No logo uploaded? We show your company name as a coloured text mark.
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="contactEmail">Contact email</Label>
                <Input
                  id="contactEmail"
                  name="contactEmail"
                  type="email"
                  value={contactEmail}
                  onChange={(event) => setContactEmail(event.target.value)}
                  placeholder="hello@company.in"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contactPhone">Contact phone</Label>
                <Input
                  id="contactPhone"
                  name="contactPhone"
                  value={contactPhone}
                  onChange={(event) => setContactPhone(event.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address">Business address</Label>
              <Textarea
                id="address"
                name="address"
                rows={2}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="City, State, India"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="defaultBookingUrl">Default Google Calendar booking URL</Label>
              <Input
                id="defaultBookingUrl"
                name="defaultBookingUrl"
                type="url"
                value={defaultBookingUrl}
                onChange={(event) => setDefaultBookingUrl(event.target.value)}
                placeholder="https://calendar.app.google/..."
              />
            </div>

            {formError ? (
              <p
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {formError}
              </p>
            ) : null}
            {saveMessage ? (
              <p
                role="status"
                className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
              >
                {saveMessage}
              </p>
            ) : null}

            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save settings"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <BrandHeaderPreview
        companyName={companyName}
        logoDataUrl={logoDataUrl}
        brandColor={validHex}
        contactEmail={contactEmail || null}
        contactPhone={contactPhone || null}
        address={address || null}
      />
    </div>
  );
}
