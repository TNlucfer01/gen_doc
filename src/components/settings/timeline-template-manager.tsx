"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createTimelineTemplateItemSchema } from "@/lib/timeline";
import {
  createTimelineTemplateItemAction,
  deleteTimelineTemplateItemAction,
  reorderTimelineTemplateItemsAction,
  updateTimelineTemplateItemAction,
} from "@/server/actions/timeline";
import type { TimelineTemplateItemDto } from "@/server/dal/dto";

interface TimelineTemplateManagerProps {
  initialItems: TimelineTemplateItemDto[];
}

export function TimelineTemplateManager({ initialItems }: TimelineTemplateManagerProps) {
  const [items, setItems] = useState<TimelineTemplateItemDto[]>(initialItems);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editDayOffset, setEditDayOffset] = useState(0);

  const [newLabel, setNewLabel] = useState("");
  const [newDayOffset, setNewDayOffset] = useState(0);
  const [isAdding, setIsAdding] = useState(false);

  async function handleSaveEdit(id: string) {
    setError(null);
    const result = await updateTimelineTemplateItemAction({
      id,
      label: editLabel,
      dayOffset: Number(editDayOffset),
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
    const result = await deleteTimelineTemplateItemAction({ id });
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

    const result = await reorderTimelineTemplateItemsAction({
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

    const parsed = createTimelineTemplateItemSchema.safeParse({
      label: newLabel,
      dayOffset: Number(newDayOffset),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid milestone.");
      return;
    }

    setIsAdding(true);
    try {
      const result = await createTimelineTemplateItemAction(parsed.data);
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      setItems((prev) => [...prev, result.data]);
      setNewLabel("");
      setNewDayOffset(0);
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Standard timeline milestones ({items.length})</CardTitle>
          <CardDescription>
            Calendar-day offsets added to each new client’s Start Date (day 0 = Start Date).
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
            <p className="py-4 text-sm text-zinc-500">No timeline milestones configured yet.</p>
          ) : (
            <ul className="divide-y divide-zinc-200">
              {items.map((item, index) => (
                <li key={item.id} className="py-3">
                  {editingId === item.id ? (
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="min-w-52 flex-1 space-y-1">
                        <Label htmlFor={`edit-tl-label-${item.id}`}>Label</Label>
                        <Input
                          id={`edit-tl-label-${item.id}`}
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                        />
                      </div>
                      <div className="w-32 space-y-1">
                        <Label htmlFor={`edit-tl-day-${item.id}`}>Day offset</Label>
                        <Input
                          id={`edit-tl-day-${item.id}`}
                          type="number"
                          min={0}
                          value={editDayOffset}
                          onChange={(e) => setEditDayOffset(Number(e.target.value))}
                        />
                      </div>
                      <Button type="button" size="sm" onClick={() => void handleSaveEdit(item.id)}>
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
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-zinc-900">{item.label}</p>
                        <p className="text-xs text-zinc-500">Day +{item.dayOffset}</p>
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
                          onClick={() => {
                            setEditingId(item.id);
                            setEditLabel(item.label);
                            setEditDayOffset(item.dayOffset);
                          }}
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
            Add timeline milestone
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="new-tl-label">Milestone label</Label>
              <Input
                id="new-tl-label"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. Design review"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="new-tl-day">Day offset</Label>
              <Input
                id="new-tl-day"
                type="number"
                min={0}
                value={newDayOffset}
                onChange={(e) => setNewDayOffset(Number(e.target.value))}
                required
              />
            </div>
            <div className="sm:col-span-3">
              <Button type="submit" disabled={isAdding}>
                {isAdding ? "Adding..." : "Add milestone"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
