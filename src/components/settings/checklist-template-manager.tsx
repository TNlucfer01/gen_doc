"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CHECKLIST_MARKERS,
  CHECKLIST_MARKER_LABELS,
  CHECKLIST_SECTIONS,
  CHECKLIST_SECTION_LABELS,
  createChecklistTemplateItemSchema,
  type ChecklistMarkerValue,
  type ChecklistSectionValue,
} from "@/lib/checklist";
import { FIRST_HOUR_OFFSET_MINUTES, FIRST_WEEK_OFFSET_MINUTES } from "@/lib/time";
import {
  createChecklistTemplateItemAction,
  deleteChecklistTemplateItemAction,
  reorderChecklistTemplateItemsAction,
  updateChecklistTemplateItemAction,
} from "@/server/actions/checklist";
import type { ChecklistTemplateItemDto, TemplateDto } from "@/server/dal/dto";

interface ChecklistTemplateManagerProps {
  initialItems: ChecklistTemplateItemDto[];
  templates: TemplateDto[];
}

export function ChecklistTemplateManager({
  initialItems,
  templates,
}: ChecklistTemplateManagerProps) {
  const [items, setItems] = useState<ChecklistTemplateItemDto[]>(initialItems);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSection, setEditSection] = useState<ChecklistSectionValue>("first_hour");
  const [editGroupLabel, setEditGroupLabel] = useState("");
  const [editLabel, setEditLabel] = useState("");
  const [editOffset, setEditOffset] = useState(60);
  const [editTemplateId, setEditTemplateId] = useState<string>("");
  const [editMarker, setEditMarker] = useState<string>("");

  const [newSection, setNewSection] = useState<ChecklistSectionValue>("first_hour");
  const [newGroupLabel, setNewGroupLabel] = useState("1. Agreement signed");
  const [newLabel, setNewLabel] = useState("");
  const [newOffset, setNewOffset] = useState(FIRST_HOUR_OFFSET_MINUTES);
  const [newTemplateId, setNewTemplateId] = useState("");
  const [newMarker, setNewMarker] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const templateNameById = new Map(templates.map((t) => [t.id, t.name]));

  function startEdit(item: ChecklistTemplateItemDto) {
    setEditingId(item.id);
    setEditSection(item.section);
    setEditGroupLabel(item.groupLabel);
    setEditLabel(item.label);
    setEditOffset(item.dueOffsetMinutes);
    setEditTemplateId(item.templateId ?? "");
    setEditMarker(item.marker ?? "");
    setError(null);
  }

  async function handleSaveEdit(id: string) {
    setError(null);
    const result = await updateChecklistTemplateItemAction({
      id,
      section: editSection,
      groupLabel: editGroupLabel,
      label: editLabel,
      dueOffsetMinutes: Number(editOffset),
      templateId: editTemplateId || null,
      marker: (editMarker || null) as ChecklistMarkerValue | null,
    });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setItems((prev) => prev.map((row) => (row.id === id ? result.data : row)));
    setEditingId(null);
  }

  async function handleDelete(id: string) {
    setError(null);
    const result = await deleteChecklistTemplateItemAction({ id });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setItems((prev) => prev.filter((row) => row.id !== id));
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setError(null);

    const next = [...items];
    const current = next[index];
    const swapWith = next[target];
    if (!current || !swapWith) return;
    next[index] = swapWith;
    next[target] = current;

    const result = await reorderChecklistTemplateItemsAction({
      orderedIds: next.map((row) => row.id),
    });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setItems(result.data);
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const parsed = createChecklistTemplateItemSchema.safeParse({
      section: newSection,
      groupLabel: newGroupLabel,
      label: newLabel,
      dueOffsetMinutes: Number(newOffset),
      templateId: newTemplateId || null,
      marker: newMarker || null,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid checklist item.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createChecklistTemplateItemAction(parsed.data);
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      setItems((prev) => [...prev, result.data]);
      setNewLabel("");
      setNewMarker("");
      setNewTemplateId("");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Standard onboarding checklist ({items.length})
          </CardTitle>
          <CardDescription>
            Copied into each newly created client workspace. Editing this template never alters
            existing clients.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </div>
          ) : null}

          {items.length === 0 ? (
            <p className="py-4 text-sm text-zinc-500">No checklist template items yet.</p>
          ) : (
            <ul className="divide-y divide-zinc-200">
              {items.map((item, index) => (
                <li key={item.id} className="py-3">
                  {editingId === item.id ? (
                    <div className="grid gap-3 rounded-lg bg-zinc-50 p-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label htmlFor={`edit-chk-section-${item.id}`}>Section</Label>
                        <select
                          id={`edit-chk-section-${item.id}`}
                          value={editSection}
                          onChange={(e) => setEditSection(e.target.value as ChecklistSectionValue)}
                          className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm"
                        >
                          {CHECKLIST_SECTIONS.map((sec) => (
                            <option key={sec} value={sec}>
                              {CHECKLIST_SECTION_LABELS[sec]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`edit-chk-group-${item.id}`}>Group label</Label>
                        <Input
                          id={`edit-chk-group-${item.id}`}
                          value={editGroupLabel}
                          onChange={(e) => setEditGroupLabel(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <Label htmlFor={`edit-chk-label-${item.id}`}>Task label</Label>
                        <Input
                          id={`edit-chk-label-${item.id}`}
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`edit-chk-offset-${item.id}`}>Due offset (minutes)</Label>
                        <Input
                          id={`edit-chk-offset-${item.id}`}
                          type="number"
                          min={1}
                          value={editOffset}
                          onChange={(e) => setEditOffset(Number(e.target.value))}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`edit-chk-tpl-${item.id}`}>Linked template</Label>
                        <select
                          id={`edit-chk-tpl-${item.id}`}
                          value={editTemplateId}
                          onChange={(e) => setEditTemplateId(e.target.value)}
                          className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm"
                        >
                          <option value="">None</option>
                          {templates.map((tpl) => (
                            <option key={tpl.id} value={tpl.id}>
                              {tpl.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <Label htmlFor={`edit-chk-marker-${item.id}`}>Automation marker</Label>
                        <select
                          id={`edit-chk-marker-${item.id}`}
                          value={editMarker}
                          onChange={(e) => setEditMarker(e.target.value)}
                          className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm"
                        >
                          <option value="">None</option>
                          {CHECKLIST_MARKERS.map((m) => (
                            <option key={m} value={m}>
                              {CHECKLIST_MARKER_LABELS[m]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center gap-2 sm:col-span-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => void handleSaveEdit(item.id)}
                        >
                          Save
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-zinc-900">{item.label}</span>
                          <Badge variant="secondary">
                            {CHECKLIST_SECTION_LABELS[item.section]}
                          </Badge>
                          <Badge variant="outline">{item.groupLabel}</Badge>
                          {item.marker ? (
                            <Badge
                              variant="outline"
                              className="border-blue-200 bg-blue-50 text-blue-800"
                            >
                              {item.marker}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-xs text-zinc-500">
                          Due +{item.dueOffsetMinutes} min
                          {item.templateId && templateNameById.get(item.templateId)
                            ? ` · Opens: ${templateNameById.get(item.templateId)}`
                            : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={index === 0}
                          aria-label={`Move ${item.label} up`}
                          onClick={() => void handleMove(index, -1)}
                        >
                          <ArrowUp className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={index === items.length - 1}
                          aria-label={`Move ${item.label} down`}
                          onClick={() => void handleMove(index, 1)}
                        >
                          <ArrowDown className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => startEdit(item)}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${item.label}`}
                          onClick={() => void handleDelete(item.id)}
                        >
                          <Trash2 className="size-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="size-4" />
            Add checklist template item
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="new-chk-section">Section</Label>
              <select
                id="new-chk-section"
                value={newSection}
                onChange={(e) => {
                  const sec = e.target.value as ChecklistSectionValue;
                  setNewSection(sec);
                  setNewOffset(
                    sec === "first_hour" ? FIRST_HOUR_OFFSET_MINUTES : FIRST_WEEK_OFFSET_MINUTES,
                  );
                }}
                className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                {CHECKLIST_SECTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    {CHECKLIST_SECTION_LABELS[sec]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-chk-group">Group label</Label>
              <Input
                id="new-chk-group"
                value={newGroupLabel}
                onChange={(e) => setNewGroupLabel(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="new-chk-label">Item label</Label>
              <Input
                id="new-chk-label"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. Confirm domain DNS access"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-chk-offset">Due offset (minutes)</Label>
              <Input
                id="new-chk-offset"
                type="number"
                min={1}
                value={newOffset}
                onChange={(e) => setNewOffset(Number(e.target.value))}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-chk-tpl">Linked template (optional)</Label>
              <select
                id="new-chk-tpl"
                value={newTemplateId}
                onChange={(e) => setNewTemplateId(e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                <option value="">None</option>
                {templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="new-chk-marker">Marker (optional)</Label>
              <select
                id="new-chk-marker"
                value={newMarker}
                onChange={(e) => setNewMarker(e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                <option value="">None</option>
                {CHECKLIST_MARKERS.map((m) => (
                  <option key={m} value={m}>
                    {CHECKLIST_MARKER_LABELS[m]}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Adding..." : "Add item"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
