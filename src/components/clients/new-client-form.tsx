"use client";

import { Check, Copy, KeyRound, Plus } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  CORE_SYSTEM_FIELD_KEYS,
  createClientInputSchema,
  validateDynamicClientFields,
} from "@/lib/clients";
import { cn } from "@/lib/utils";
import { createClientAction } from "@/server/actions/clients";
import type { CreateClientResult } from "@/server/dal/clients";
import type { FieldDefinitionDto } from "@/server/dal/dto";

interface NewClientFormProps {
  fields: FieldDefinitionDto[];
  defaultBookingUrl: string | null;
  defaultSaidYesAt: string;
  defaultStartDate: string;
  initialFieldValues?: Record<string, string>;
  duplicatedFromName?: string | null;
}

function buildInitialDynamicValues(
  fields: FieldDefinitionDto[],
  defaultBookingUrl: string | null,
  prefillValues?: Record<string, string>,
): Record<string, string> {
  const initial: Record<string, string> = {};
  for (const field of fields) {
    if (field.archivedAt !== null || CORE_SYSTEM_FIELD_KEYS.has(field.key)) {
      continue;
    }
    const prefilled = prefillValues?.[field.key];
    if (typeof prefilled === "string" && prefilled.length > 0) {
      initial[field.key] = prefilled;
    } else if (field.key === "booking_link" && defaultBookingUrl) {
      initial[field.key] = defaultBookingUrl;
    } else {
      initial[field.key] = field.defaultValue ?? "";
    }
  }
  return initial;
}

function inputTypeForField(type: FieldDefinitionDto["type"]): string {
  switch (type) {
    case "email":
      return "email";
    case "url":
      return "url";
    case "phone":
      return "tel";
    case "date":
      return "date";
    case "datetime":
      return "datetime-local";
    case "number":
      return "number";
    default:
      return "text";
  }
}

export function NewClientForm({
  fields,
  defaultBookingUrl,
  defaultSaidYesAt,
  defaultStartDate,
  initialFieldValues,
  duplicatedFromName = null,
}: NewClientFormProps) {
  const customFields = fields.filter(
    (field) => field.archivedAt === null && !CORE_SYSTEM_FIELD_KEYS.has(field.key),
  );

  const [clientName, setClientName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [saidYesAt, setSaidYesAt] = useState(defaultSaidYesAt);
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(() =>
    buildInitialDynamicValues(fields, defaultBookingUrl, initialFieldValues),
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState<CreateClientResult | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<"pin" | "link" | null>(null);

  async function handleCopy(text: string, target: "pin" | "link") {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      setTimeout(() => setCopiedTarget(null), 2000);
    } catch {
      setCopiedTarget(null);
    }
  }

  function handleResetForm() {
    setCreatedResult(null);
    setClientName("");
    setProjectName("");
    setSaidYesAt(defaultSaidYesAt);
    setStartDate(defaultStartDate);
    setFieldValues(buildInitialDynamicValues(fields, defaultBookingUrl));
    setFieldErrors({});
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = createClientInputSchema.safeParse({
      clientName,
      projectName,
      saidYesAt,
      startDate,
      fieldValues,
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        nextErrors[key] = [...(nextErrors[key] ?? []), issue.message];
      }
      setFieldErrors(nextErrors);
      setFormError(parsed.error.issues[0]?.message ?? "Please review the highlighted fields.");
      return;
    }

    const dynamicCheck = validateDynamicClientFields(parsed.data.fieldValues, fields);
    if (!dynamicCheck.ok) {
      setFieldErrors(dynamicCheck.fieldErrors);
      const firstMsg =
        Object.values(dynamicCheck.fieldErrors)[0]?.[0] ?? "Please review the required fields.";
      setFormError(firstMsg);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createClientAction(parsed.data);
      if (!result.ok) {
        setFieldErrors(result.error.fieldErrors ?? {});
        setFormError(result.error.message);
        return;
      }
      setCreatedResult(result.data);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (createdResult) {
    return (
      <Card
        data-testid="client-created-pin-panel"
        className="mx-auto max-w-2xl border-emerald-200 bg-white"
      >
        <CardHeader>
          <div className="flex items-center gap-2 text-emerald-700">
            <KeyRound className="size-5" />
            <CardTitle className="text-lg">
              {createdResult.client.clientName} created — save this PIN now
            </CardTitle>
          </div>
          <CardDescription>
            This 6-digit portal PIN is shown only once and is stored hashed. Copy and send it to
            your client separately from the welcome document link.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-zinc-500">Project</p>
              <p className="mt-1 font-medium text-zinc-900">{createdResult.client.projectName}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-500">Starter pack generated</p>
              <p className="mt-1 font-medium text-zinc-900">
                {createdResult.generatedDocumentsCount} document
                {createdResult.generatedDocumentsCount === 1 ? "" : "s"} & checklist ready
              </p>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                  Client Portal PIN (shown once)
                </p>
                <p
                  data-testid="one-time-portal-pin"
                  className="mt-1 font-mono text-2xl font-bold tracking-[0.25em] text-zinc-900"
                >
                  {createdResult.plainPin}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopy(createdResult.plainPin, "pin")}
              >
                {copiedTarget === "pin" ? (
                  <>
                    <Check className="size-3.5 text-emerald-600" />
                    Copied PIN
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    Copy PIN
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="created-portal-url">Private portal URL</Label>
            <div className="flex flex-wrap gap-2">
              <Input id="created-portal-url" readOnly value={createdResult.portalUrl} />
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleCopy(createdResult.portalUrl, "link")}
              >
                {copiedTarget === "link" ? "Copied link" : "Copy link"}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={`/clients/${createdResult.client.id}`}
              className={cn(buttonVariants({ variant: "default" }))}
            >
              Open client workspace
            </Link>
            <Button type="button" variant="outline" onClick={handleResetForm}>
              <Plus className="size-4" />
              Create another client
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">New client</h1>
          <p className="text-sm text-zinc-600">
            Enter the client’s details once to generate their documents, onboarding checklist,
            timeline, and private portal PIN.
          </p>
        </div>
        <Link href="/clients" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          Cancel
        </Link>
      </div>

      {duplicatedFromName ? (
        <div
          data-testid="duplicate-client-banner"
          className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900"
        >
          Duplicating details from <span className="font-semibold">{duplicatedFromName}</span>.
          Enter a new client name and project name; documents, checklist, timeline, and portal PIN
          will be generated fresh from current templates.
        </div>
      ) : null}

      {formError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {formError}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Client & kickoff schedule</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="client-name">
              Client Name <span className="text-red-600">*</span>
            </Label>
            <Input
              id="client-name"
              value={clientName}
              onChange={(event) => setClientName(event.target.value)}
              placeholder="e.g. Acme Robotics Pvt Ltd"
              aria-invalid={Boolean(fieldErrors.clientName)}
              required
            />
            {fieldErrors.clientName?.[0] ? (
              <p className="text-xs text-red-600">{fieldErrors.clientName[0]}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-name">
              Project Name <span className="text-red-600">*</span>
            </Label>
            <Input
              id="project-name"
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
              placeholder="e.g. Customer Portal v1"
              aria-invalid={Boolean(fieldErrors.projectName)}
              required
            />
            {fieldErrors.projectName?.[0] ? (
              <p className="text-xs text-red-600">{fieldErrors.projectName[0]}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="said-yes-at">
              Said Yes Date & Time (IST) <span className="text-red-600">*</span>
            </Label>
            <Input
              id="said-yes-at"
              type="datetime-local"
              value={saidYesAt}
              onChange={(event) => setSaidYesAt(event.target.value)}
              aria-invalid={Boolean(fieldErrors.saidYesAt)}
              required
            />
            {fieldErrors.saidYesAt?.[0] ? (
              <p className="text-xs text-red-600">{fieldErrors.saidYesAt[0]}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="start-date">
              Project Start Date <span className="text-red-600">*</span>
            </Label>
            <Input
              id="start-date"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              aria-invalid={Boolean(fieldErrors.startDate)}
              required
            />
            {fieldErrors.startDate?.[0] ? (
              <p className="text-xs text-red-600">{fieldErrors.startDate[0]}</p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {customFields.length > 0 ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">Template & document fields</CardTitle>
              <Link
                href="/settings/fields"
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                Manage fields
              </Link>
            </div>
            <CardDescription>
              Optional blank fields render as highlighted{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">[Field Label]</code> markers
              until filled later.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {customFields.map((field) => {
              const value = fieldValues[field.key] ?? "";
              const error = fieldErrors[field.key]?.[0];
              const isWide = field.type === "long_text";

              return (
                <div key={field.id} className={cn("space-y-1.5", isWide ? "sm:col-span-2" : "")}>
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`field-${field.key}`}>
                      {field.label}
                      {field.required ? <span className="ml-1 text-red-600">*</span> : null}
                    </Label>
                    {field.type === "currency_inr" ? (
                      <Badge variant="outline" className="text-[10px]">
                        ₹ INR
                      </Badge>
                    ) : null}
                  </div>

                  {field.type === "long_text" ? (
                    <Textarea
                      id={`field-${field.key}`}
                      rows={3}
                      value={value}
                      onChange={(event) =>
                        setFieldValues((prev) => ({ ...prev, [field.key]: event.target.value }))
                      }
                      aria-invalid={Boolean(error)}
                      required={field.required}
                    />
                  ) : (
                    <Input
                      id={`field-${field.key}`}
                      type={inputTypeForField(field.type)}
                      inputMode={field.type === "currency_inr" ? "decimal" : undefined}
                      value={value}
                      onChange={(event) =>
                        setFieldValues((prev) => ({ ...prev, [field.key]: event.target.value }))
                      }
                      placeholder={field.type === "currency_inr" ? "e.g. 25000" : undefined}
                      aria-invalid={Boolean(error)}
                      required={field.required}
                    />
                  )}

                  {error ? <p className="text-xs text-red-600">{error}</p> : null}
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : null}

      <div className="flex items-center justify-end gap-3">
        <Link href="/clients" className={cn(buttonVariants({ variant: "outline" }))}>
          Cancel
        </Link>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating client & docs..." : "Create client & generate documents"}
        </Button>
      </div>
    </form>
  );
}
