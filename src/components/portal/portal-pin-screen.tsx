"use client";

import { Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { verifyPortalPinSchema } from "@/lib/portal";
import { unlockPortalWithPinAction } from "@/server/actions/portal";

interface PortalPinScreenProps {
  token: string;
  companyName: string;
  logoDataUrl: string | null;
  brandColor: string;
  projectName: string;
  initialLockedMinutes: number;
}

export function PortalPinScreen({
  token,
  companyName,
  logoDataUrl,
  brandColor,
  projectName,
  initialLockedMinutes,
}: PortalPinScreenProps) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(
    initialLockedMinutes > 0
      ? `Portal access temporarily locked. Try again in ${initialLockedMinutes} minute${initialLockedMinutes === 1 ? "" : "s"}.`
      : null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = verifyPortalPinSchema.safeParse({ token, pin });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please enter your PIN.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await unlockPortalWithPinAction(parsed.data);
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-10">
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        {logoDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoDataUrl}
            alt={`${companyName} logo`}
            className="h-10 w-auto max-w-[180px] object-contain"
          />
        ) : (
          <span className="text-xl font-bold tracking-tight" style={{ color: brandColor }}>
            {companyName}
          </span>
        )}
      </div>

      <Card className="w-full max-w-sm shadow-sm">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-700">
            <Lock className="size-5" />
          </div>
          <CardTitle className="text-lg">Client Portal</CardTitle>
          <CardDescription>{projectName} · Enter your PIN to continue</CardDescription>
        </CardHeader>
        <CardContent>
          <form noValidate onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="portal-pin-input">Portal PIN</Label>
              <Input
                id="portal-pin-input"
                type="password"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="6-digit PIN"
                value={pin}
                onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
                className="min-h-11 text-center font-mono text-lg tracking-[0.35em]"
                required
              />
            </div>

            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                {error}
              </div>
            ) : null}

            <Button type="submit" className="min-h-11 w-full" disabled={isSubmitting}>
              {isSubmitting ? "Verifying..." : "Unlock portal"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
