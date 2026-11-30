"use client";

import { CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { acceptAgreementSchema } from "@/lib/portal";
import { acceptPortalAgreementAction } from "@/server/actions/portal";

interface AgreementAcceptFormProps {
  token: string;
  documentId: string;
  documentUpdatedAt: string;
  brandColor: string;
}

export function AgreementAcceptForm({
  token,
  documentId,
  documentUpdatedAt,
  brandColor,
}: AgreementAcceptFormProps) {
  const router = useRouter();
  const [typedName, setTypedName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = acceptAgreementSchema.safeParse({
      token,
      documentId,
      typedName,
      agreed,
      expectedUpdatedAt: documentUpdatedAt,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please complete the acceptance details.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await acceptPortalAgreementAction(parsed.data);
      if (!result.ok) {
        setError(result.error.message);
        if (result.error.code === "CONFLICT") {
          router.refresh();
        }
        return;
      }
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="border-zinc-300 shadow-sm" data-testid="agreement-accept-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CheckCircle2 className="size-4 text-emerald-700" />
          Accept service agreement
        </CardTitle>
        <CardDescription>
          Type your full legal name and confirm below to sign and lock this agreement. Your name,
          timestamp, and IP address will be recorded.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="agreement-typed-name">Full name</Label>
            <Input
              id="agreement-typed-name"
              value={typedName}
              onChange={(event) => setTypedName(event.target.value)}
              placeholder="e.g. Riya Sharma"
              maxLength={100}
              disabled={isSubmitting}
              className="min-h-11 text-base"
              required
            />
          </div>

          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base text-zinc-800">
            <Checkbox
              id="agreement-agree-checkbox"
              checked={agreed}
              onCheckedChange={(checked) => setAgreed(Boolean(checked))}
              disabled={isSubmitting}
            />
            <span>I have read and agree</span>
          </label>

          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            disabled={isSubmitting}
            style={{ backgroundColor: brandColor }}
            className="min-h-11 w-full text-white sm:w-auto"
          >
            {isSubmitting ? "Recording acceptance..." : "Accept & Lock Agreement"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
