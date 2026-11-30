"use client";

import { Clock, ExternalLink, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CHECKLIST_SECTIONS,
  CHECKLIST_SECTION_LABELS,
  type ChecklistSectionValue,
} from "@/lib/checklist";
import {
  FIRST_HOUR_OFFSET_MINUTES,
  FIRST_WEEK_OFFSET_MINUTES,
  formatElapsedSince,
  formatIstDateTime,
  isChecklistItemOverdue,
} from "@/lib/time";
import { cn } from "@/lib/utils";
import {
  createClientChecklistItemAction,
  deleteClientChecklistItemAction,
  toggleClientChecklistItemAction,
  updateClientChecklistItemAction,
} from "@/server/actions/checklist";
import type { ClientChecklistItemDto } from "@/server/dal/dto";

interface ChecklistTabPanelProps {
  clientId: string;
  saidYesAt: string;
  initialNowIso: string;
  initialItems: ClientChecklistItemDto[];
}

export function ChecklistTabPanel({
  clientId,
  saidYesAt,
  initialNowIso,
  initialItems,
}: ChecklistTabPanelProps) {
  const [items, setItems] = useState<ClientChecklistItemDto[]>(initialItems);
  const [now, setNow] = useState<Date>(() => new Date(initialNowIso));
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editGroupLabel, setEditGroupLabel] = useState("");

  const [newSection, setNewSection] = useState<ChecklistSectionValue>("first_hour");
  const [newGroupLabel, setNewGroupLabel] = useState("Follow-up");
  const [newLabel, setNewLabel] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 30_000);
    return () => clearInterval(interval);
  }, []);

  const completedCount = items.filter((item) => item.doneAt !== null).length;
  const overdueCount = items.filter((item) =>
    isChecklistItemOverdue(item.dueAt, item.doneAt, now),
  ).length;
  const progressPct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const groupedBySection = useMemo(() => {
    return CHECKLIST_SECTIONS.map((section) => {
      const sectionItems = items.filter((item) => item.section === section);
      const groups = new Map<string, ClientChecklistItemDto[]>();
      for (const item of sectionItems) {
        const list = groups.get(item.groupLabel) ?? [];
        list.push(item);
        groups.set(item.groupLabel, list);
      }
      return {
        section,
        label: CHECKLIST_SECTION_LABELS[section],
        groups: Array.from(groups.entries()),
      };
    });
  }, [items]);

  async function handleToggle(item: ClientChecklistItemDto, done: boolean) {
    setError(null);
    const result = await toggleClientChecklistItemAction({ id: item.id, done });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setItems((prev) => prev.map((row) => (row.id === item.id ? result.data : row)));
  }

  async function handleSaveEdit(item: ClientChecklistItemDto) {
    setError(null);
    const result = await updateClientChecklistItemAction({
      id: item.id,
      label: editLabel,
      groupLabel: editGroupLabel,
    });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setItems((prev) => prev.map((row) => (row.id === item.id ? result.data : row)));
    setEditingId(null);
  }

  async function handleDelete(id: string) {
    setError(null);
    const result = await deleteClientChecklistItemAction({ id });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setItems((prev) => prev.filter((row) => row.id !== id));
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newLabel.trim()) return;
    setError(null);
    setIsAdding(true);
    try {
      const result = await createClientChecklistItemAction({
        clientId,
        section: newSection,
        groupLabel: newGroupLabel.trim() || "Custom",
        label: newLabel.trim(),
        dueOffsetMinutes:
          newSection === "first_hour" ? FIRST_HOUR_OFFSET_MINUTES : FIRST_WEEK_OFFSET_MINUTES,
        documentId: null,
      });
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      setItems((prev) => [...prev, result.data]);
      setNewLabel("");
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-zinc-900">
              <Clock className="size-4 text-zinc-500" />
              <span data-testid="checklist-timer">{formatElapsedSince(saidYesAt, now)}</span>
              {overdueCount > 0 ? (
                <Badge variant="destructive" data-testid="checklist-overdue-count">
                  {overdueCount} overdue
                </Badge>
              ) : null}
            </div>
            <p className="text-xs text-zinc-500">
              {completedCount} of {items.length} tasks done ({progressPct}%)
            </p>
          </div>

          <div className="h-2.5 w-full max-w-xs overflow-hidden rounded-full bg-zinc-200">
            <div
              data-testid="checklist-progress-bar"
              className="h-full bg-emerald-600 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {groupedBySection.map(({ section, label, groups }) => (
        <Card key={section}>
          <CardHeader>
            <CardTitle className="text-base">{label}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {groups.length === 0 ? (
              <p className="text-sm text-zinc-500">No items in this section.</p>
            ) : (
              groups.map(([groupLabel, groupItems]) => (
                <div key={groupLabel} className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    {groupLabel}
                  </h3>
                  <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200">
                    {groupItems.map((item) => {
                      const overdue = isChecklistItemOverdue(item.dueAt, item.doneAt, now);
                      const isDone = item.doneAt !== null;

                      return (
                        <li
                          key={item.id}
                          data-testid={`checklist-item-${item.id}`}
                          className={cn(
                            "flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-sm",
                            overdue ? "bg-red-50/70" : "",
                          )}
                        >
                          {editingId === item.id ? (
                            <div className="flex flex-1 flex-wrap items-center gap-2">
                              <Input
                                aria-label="Edit item label"
                                value={editLabel}
                                onChange={(e) => setEditLabel(e.target.value)}
                                className="max-w-sm"
                              />
                              <Input
                                aria-label="Edit group label"
                                value={editGroupLabel}
                                onChange={(e) => setEditGroupLabel(e.target.value)}
                                className="max-w-48"
                              />
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => void handleSaveEdit(item)}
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
                          ) : (
                            <>
                              <label className="flex min-w-0 flex-1 items-start gap-2.5">
                                <Checkbox
                                  checked={isDone}
                                  onCheckedChange={(checked) =>
                                    void handleToggle(item, Boolean(checked))
                                  }
                                />
                                <div className="space-y-0.5">
                                  <p
                                    className={cn(
                                      "font-medium",
                                      isDone
                                        ? "text-zinc-400 line-through"
                                        : overdue
                                          ? "text-red-700"
                                          : "text-zinc-900",
                                    )}
                                  >
                                    {item.label}
                                  </p>
                                  <p
                                    className={cn(
                                      "text-xs",
                                      overdue ? "font-medium text-red-600" : "text-zinc-500",
                                    )}
                                  >
                                    Due {formatIstDateTime(item.dueAt)}
                                    {overdue ? " · Overdue" : ""}
                                    {isDone && item.doneAt
                                      ? ` · Done ${formatIstDateTime(item.doneAt)}`
                                      : ""}
                                  </p>
                                </div>
                              </label>

                              <div className="flex flex-wrap items-center gap-1.5">
                                {item.documentId ? (
                                  <Link
                                    href={`/clients/${clientId}/documents/${item.documentId}`}
                                    className={cn(
                                      buttonVariants({ variant: "outline", size: "xs" }),
                                    )}
                                  >
                                    <ExternalLink className="size-3" />
                                    Open document
                                  </Link>
                                ) : null}
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="ghost"
                                  onClick={() => {
                                    setEditingId(item.id);
                                    setEditLabel(item.label);
                                    setEditGroupLabel(item.groupLabel);
                                  }}
                                >
                                  Edit
                                </Button>
                                <Button
                                  type="button"
                                  size="icon-xs"
                                  variant="ghost"
                                  aria-label={`Remove ${item.label}`}
                                  onClick={() => void handleDelete(item.id)}
                                >
                                  <Trash2 className="size-3.5 text-red-600" />
                                </Button>
                              </div>
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="size-4" />
            Add task for this client
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="client-chk-section">Section</Label>
              <select
                id="client-chk-section"
                value={newSection}
                onChange={(e) => setNewSection(e.target.value as ChecklistSectionValue)}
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
              <Label htmlFor="client-chk-group">Group</Label>
              <Input
                id="client-chk-group"
                value={newGroupLabel}
                onChange={(e) => setNewGroupLabel(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="client-chk-label">Task</Label>
              <div className="flex gap-2">
                <Input
                  id="client-chk-label"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Custom follow-up item..."
                  required
                />
                <Button type="submit" disabled={isAdding}>
                  {isAdding ? "Adding..." : "Add"}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
