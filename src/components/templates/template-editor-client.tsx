"use client";

import { AlertTriangle, ArrowLeft, Copy, Eye, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { EditorFieldOption } from "@/components/editor/field-node";
import { TiptapEditor } from "@/components/editor/tiptap-editor";
import { BrandHeaderPreview } from "@/components/settings/brand-header-preview";
import { TiptapDocPreview } from "@/components/templates/tiptap-doc-preview";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  TEMPLATE_KINDS,
  TEMPLATE_KIND_LABELS,
  findTemplateFieldWarnings,
  type TemplateKindValue,
} from "@/lib/templates";
import { sanitizeTiptapDoc, type TiptapDoc } from "@/lib/tiptap/schema";
import { cn } from "@/lib/utils";
import {
  archiveTemplateAction,
  duplicateTemplateAction,
  updateTemplateAction,
} from "@/server/actions/templates";
import type { FieldDefinitionDto, SettingsDto, TemplateDto } from "@/server/dal/dto";

interface TemplateEditorClientProps {
  initialTemplate: TemplateDto;
  fields: FieldDefinitionDto[];
  settings: SettingsDto;
}

export function TemplateEditorClient({
  initialTemplate,
  fields,
  settings,
}: TemplateEditorClientProps) {
  const router = useRouter();
  const [templateState, setTemplateState] = useState<TemplateDto>(initialTemplate);
  const [name, setName] = useState(initialTemplate.name);
  const [kind, setKind] = useState<TemplateKindValue>(initialTemplate.kind);
  const [autoCreate, setAutoCreate] = useState(initialTemplate.autoCreate);
  const [defaultShowInPortal, setDefaultShowInPortal] = useState(
    initialTemplate.defaultShowInPortal,
  );
  const [doc, setDoc] = useState<TiptapDoc>(() => sanitizeTiptapDoc(initialTemplate.content));
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const latestMetaRef = useRef({
    name,
    kind,
    autoCreate,
    defaultShowInPortal,
    doc,
  });

  useEffect(() => {
    latestMetaRef.current = { name, kind, autoCreate, defaultShowInPortal, doc };
  }, [name, kind, autoCreate, defaultShowInPortal, doc]);

  const editorFields: EditorFieldOption[] = useMemo(() => {
    const fieldItems: EditorFieldOption[] = fields.map((field) => ({
      key: field.key,
      label: field.label,
      archived: field.archivedAt !== null,
    }));
    if (!fieldItems.some((item) => item.key === "timeline")) {
      fieldItems.push({
        key: "timeline",
        label: "Project timeline block",
        archived: false,
      });
    }
    return fieldItems;
  }, [fields]);

  const fieldWarnings = useMemo(() => findTemplateFieldWarnings(doc, fields), [doc, fields]);

  async function saveTemplate(nextDoc?: TiptapDoc) {
    const current = latestMetaRef.current;
    const trimmedName = current.name.trim();
    if (!trimmedName) {
      setErrorMessage("Template name cannot be empty.");
      throw new Error("Template name cannot be empty.");
    }

    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const result = await updateTemplateAction({
        id: templateState.id,
        name: trimmedName,
        kind: current.kind,
        autoCreate: current.autoCreate,
        defaultShowInPortal: current.defaultShowInPortal,
        content: nextDoc ?? current.doc,
      });

      if (!result.ok) {
        setErrorMessage(result.error.message);
        throw new Error(result.error.message);
      }

      setTemplateState(result.data);
      setStatusMessage("Template saved.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAutosave(updatedDoc: TiptapDoc) {
    setDoc(updatedDoc);
    if (!latestMetaRef.current.name.trim()) {
      return;
    }
    await saveTemplate(updatedDoc);
  }

  async function handleDuplicate() {
    setErrorMessage(null);
    const result = await duplicateTemplateAction({ id: templateState.id });
    if (!result.ok) {
      setErrorMessage(result.error.message);
      return;
    }
    router.push(`/templates/${result.data.id}`);
  }

  async function handleArchiveToggle() {
    setErrorMessage(null);
    const nextArchived = templateState.archivedAt === null;
    const result = await archiveTemplateAction({
      id: templateState.id,
      archived: nextArchived,
    });
    if (!result.ok) {
      setErrorMessage(result.error.message);
      return;
    }
    setTemplateState(result.data);
    setStatusMessage(nextArchived ? "Template archived." : "Template restored.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/templates"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            <ArrowLeft className="size-3.5" />
            Templates
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
            {name.trim() || templateState.name}
          </h1>
          {templateState.archivedAt ? <Badge variant="outline">Archived</Badge> : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={mode === "preview" ? "secondary" : "outline"}
            size="sm"
            onClick={() => setMode((prev) => (prev === "edit" ? "preview" : "edit"))}
          >
            <Eye className="size-3.5" />
            {mode === "preview" ? "Back to editor" : "Preview"}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => void handleDuplicate()}>
            <Copy className="size-3.5" />
            Duplicate
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleArchiveToggle()}
          >
            {templateState.archivedAt ? "Restore" : "Archive"}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isSaving}
            onClick={() => {
              void saveTemplate().catch(() => {});
            }}
          >
            <Save className="size-3.5" />
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      ) : null}

      {statusMessage ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {statusMessage}
        </div>
      ) : null}

      {fieldWarnings.length > 0 ? (
        <div
          role="status"
          data-testid="template-field-warning"
          className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
          <div>
            <p className="font-medium">
              This template references {fieldWarnings.length} archived or unknown field
              {fieldWarnings.length === 1 ? "" : "s"}.
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              They will render as brackets in generated documents:{" "}
              {fieldWarnings.map((item) => `{{${item.key}}} (${item.reason})`).join(", ")}.
            </p>
          </div>
        </div>
      ) : null}

      <Card>
        <CardContent className="grid gap-4 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="edit-template-name">Template name</Label>
            <Input
              id="edit-template-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={120}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-template-kind">Kind</Label>
            <select
              id="edit-template-kind"
              value={kind}
              onChange={(event) => setKind(event.target.value as TemplateKindValue)}
              className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {TEMPLATE_KINDS.map((itemKind) => (
                <option key={itemKind} value={itemKind}>
                  {TEMPLATE_KIND_LABELS[itemKind]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col justify-center gap-2 pt-2">
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <Checkbox
                checked={autoCreate}
                onCheckedChange={(checked) => setAutoCreate(Boolean(checked))}
              />
              Auto-create for new clients
            </label>
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <Checkbox
                checked={defaultShowInPortal}
                onCheckedChange={(checked) => setDefaultShowInPortal(Boolean(checked))}
              />
              Show in portal by default
            </label>
          </div>
        </CardContent>
      </Card>

      {mode === "edit" ? (
        <TiptapEditor
          initialContent={doc}
          fields={editorFields}
          autosaveMs={1500}
          onChange={setDoc}
          onAutosave={handleAutosave}
        />
      ) : (
        <div className="mx-auto max-w-[820px] space-y-6 rounded-xl border border-border bg-white p-8 shadow-sm">
          <BrandHeaderPreview
            companyName={settings.companyName}
            logoDataUrl={settings.logoDataUrl}
            brandColor={settings.brandColor}
            contactEmail={settings.contactEmail}
            contactPhone={settings.contactPhone}
            address={settings.address}
          />
          <TiptapDocPreview doc={doc} fields={fields} />
        </div>
      )}
    </div>
  );
}
