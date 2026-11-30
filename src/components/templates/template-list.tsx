"use client";

import { ArrowDown, ArrowUp, Copy, Eye, FileEdit, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  TEMPLATE_KINDS,
  TEMPLATE_KIND_DEFAULT_PORTAL,
  TEMPLATE_KIND_LABELS,
  createTemplateSchema,
  type TemplateKindValue,
} from "@/lib/templates";
import { cn } from "@/lib/utils";
import {
  archiveTemplateAction,
  createTemplateAction,
  duplicateTemplateAction,
  reorderTemplatesAction,
} from "@/server/actions/templates";
import type { TemplateDto } from "@/server/dal/dto";

interface TemplateListProps {
  initialTemplates: TemplateDto[];
}

export function TemplateList({ initialTemplates }: TemplateListProps) {
  const router = useRouter();
  const [templates, setTemplates] = useState<TemplateDto[]>(initialTemplates);
  const [showArchived, setShowArchived] = useState(false);

  const [newName, setNewName] = useState("");
  const [newKind, setNewKind] = useState<TemplateKindValue>("other");
  const [newAutoCreate, setNewAutoCreate] = useState(false);
  const [newDefaultShowInPortal, setNewDefaultShowInPortal] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const activeTemplates = templates.filter((item) => item.archivedAt === null);
  const archivedTemplates = templates.filter((item) => item.archivedAt !== null);

  function handleKindChange(kind: TemplateKindValue) {
    setNewKind(kind);
    setNewDefaultShowInPortal(TEMPLATE_KIND_DEFAULT_PORTAL[kind]);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = createTemplateSchema.safeParse({
      name: newName,
      kind: newKind,
      autoCreate: newAutoCreate,
      defaultShowInPortal: newDefaultShowInPortal,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Invalid template details.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createTemplateAction(parsed.data);
      if (!result.ok) {
        setFormError(result.error.message);
        return;
      }
      setTemplates((prev) => [...prev, result.data]);
      setNewName("");
      router.push(`/templates/${result.data.id}`);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDuplicate(id: string) {
    setListError(null);
    const result = await duplicateTemplateAction({ id });
    if (!result.ok) {
      setListError(result.error.message);
      return;
    }
    setTemplates((prev) => [...prev, result.data]);
  }

  async function handleArchiveToggle(item: TemplateDto, archived: boolean) {
    setListError(null);
    const result = await archiveTemplateAction({ id: item.id, archived });
    if (!result.ok) {
      setListError(result.error.message);
      return;
    }
    setTemplates((prev) => prev.map((row) => (row.id === item.id ? result.data : row)));
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= activeTemplates.length) {
      return;
    }
    setListError(null);

    const reorderedActive = [...activeTemplates];
    const current = reorderedActive[index];
    const swapWith = reorderedActive[targetIndex];
    if (!current || !swapWith) {
      return;
    }
    reorderedActive[index] = swapWith;
    reorderedActive[targetIndex] = current;

    const orderedIds = [
      ...reorderedActive.map((item) => item.id),
      ...archivedTemplates.map((item) => item.id),
    ];

    const result = await reorderTemplatesAction({ orderedIds });
    if (!result.ok) {
      setListError(result.error.message);
      return;
    }
    setTemplates(result.data);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Templates</h1>
          <p className="text-sm text-zinc-600">
            Reusable documents and messages inserted when a new client is created. Type{" "}
            <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">{"{{"}</code> inside any
            template to insert a client field.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowArchived((prev) => !prev)}
        >
          {showArchived
            ? `Hide archived (${archivedTemplates.length})`
            : `Show archived (${archivedTemplates.length})`}
        </Button>
      </div>

      {listError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {listError}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Active templates ({activeTemplates.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {activeTemplates.length === 0 ? (
            <p className="py-4 text-sm text-zinc-500">
              No active templates yet. Create your first template below or run the starter seed.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-200">
              {activeTemplates.map((item, index) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/templates/${item.id}`}
                        className="font-medium text-zinc-900 hover:underline"
                      >
                        {item.name}
                      </Link>
                      <Badge variant="secondary">{TEMPLATE_KIND_LABELS[item.kind]}</Badge>
                      {item.autoCreate ? (
                        <Badge variant="outline" className="text-xs">
                          Auto-create
                        </Badge>
                      ) : null}
                      {item.defaultShowInPortal ? (
                        <Badge
                          variant="outline"
                          className="border-emerald-200 bg-emerald-50 text-xs text-emerald-800"
                        >
                          <Eye className="mr-1 size-3" />
                          Portal by default
                        </Badge>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Move ${item.name} up`}
                      disabled={index === 0}
                      onClick={() => void handleMove(index, -1)}
                    >
                      <ArrowUp className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Move ${item.name} down`}
                      disabled={index === activeTemplates.length - 1}
                      onClick={() => void handleMove(index, 1)}
                    >
                      <ArrowDown className="size-4" />
                    </Button>
                    <Link
                      href={`/templates/${item.id}`}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                    >
                      <FileEdit className="size-3.5" />
                      Edit
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleDuplicate(item.id)}
                    >
                      <Copy className="size-3.5" />
                      Duplicate
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleArchiveToggle(item, true)}
                    >
                      Archive
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {showArchived && archivedTemplates.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-zinc-600">
              Archived templates ({archivedTemplates.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-zinc-200">
              {archivedTemplates.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-zinc-500"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/templates/${item.id}`} className="font-medium hover:underline">
                      {item.name}
                    </Link>
                    <Badge variant="outline">{TEMPLATE_KIND_LABELS[item.kind]}</Badge>
                    <Badge variant="outline">Archived</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/templates/${item.id}`}
                      className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                    >
                      Open
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleArchiveToggle(item, false)}
                    >
                      Restore
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="size-4" />
            New template
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="template-name">Template name</Label>
                <Input
                  id="template-name"
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  placeholder="e.g. Monthly Progress Update"
                  required
                  maxLength={120}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="template-kind">Kind</Label>
                <select
                  id="template-kind"
                  value={newKind}
                  onChange={(event) => handleKindChange(event.target.value as TemplateKindValue)}
                  className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {TEMPLATE_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {TEMPLATE_KIND_LABELS[kind]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-zinc-700">
                <Checkbox
                  checked={newAutoCreate}
                  onCheckedChange={(checked) => setNewAutoCreate(Boolean(checked))}
                />
                Auto-create for every new client
              </label>
              <label className="flex items-center gap-2 text-sm text-zinc-700">
                <Checkbox
                  checked={newDefaultShowInPortal}
                  onCheckedChange={(checked) => setNewDefaultShowInPortal(Boolean(checked))}
                />
                Show in portal by default
              </label>
            </div>

            {formError ? (
              <p role="alert" className="text-sm text-red-600">
                {formError}
              </p>
            ) : null}

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create & open editor"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
