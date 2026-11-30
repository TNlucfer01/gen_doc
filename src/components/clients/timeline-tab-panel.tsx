"use client";

import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatIstDate } from "@/lib/time";
import {
  createClientTimelineItemAction,
  deleteClientTimelineItemAction,
  recalculateClientTimelineAction,
  updateClientTimelineItemAction,
} from "@/server/actions/timeline";
import type { ClientTimelineItemDto } from "@/server/dal/dto";

interface TimelineTabPanelProps {
  clientId: string;
  startDate: string;
  initialItems: ClientTimelineItemDto[];
}

export function TimelineTabPanel({ clientId, startDate, initialItems }: TimelineTabPanelProps) {
  const [items, setItems] = useState<ClientTimelineItemDto[]>(initialItems);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editDate, setEditDate] = useState(startDate);

  const [newLabel, setNewLabel] = useState("");
  const [newDate, setNewDate] = useState(startDate);
  const [isAdding, setIsAdding] = useState(false);

  const [recalcOpen, setRecalcOpen] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);

  async function handleSaveEdit(id: string) {
    setError(null);
    setNotice(null);
    const result = await updateClientTimelineItemAction({
      id,
      label: editLabel,
      date: editDate,
    });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setItems((prev) => prev.map((row) => (row.id === id ? result.data : row)));
    setEditingId(null);
    setNotice("Timeline updated. Welcome & Plan documents keep their creation-time snapshots.");
  }

  async function handleDelete(id: string) {
    setError(null);
    setNotice(null);
    const result = await deleteClientTimelineItemAction({ id });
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
    setNotice(null);
    setIsAdding(true);
    try {
      const result = await createClientTimelineItemAction({
        clientId,
        label: newLabel.trim(),
        date: newDate,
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

  async function handleConfirmRecalculate() {
    setError(null);
    setNotice(null);
    setIsRecalculating(true);
    try {
      const result = await recalculateClientTimelineAction({ clientId });
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      setItems(result.data);
      setRecalcOpen(false);
      setNotice("Timeline recalculated from template and client start date.");
    } finally {
      setIsRecalculating(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Project timeline ({items.length})</CardTitle>
            <CardDescription>
              Start date: {formatIstDate(startDate)}. Shown to clients inside the portal.
            </CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => setRecalcOpen(true)}>
            <RefreshCw className="size-3.5" />
            Recalculate from start date
          </Button>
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

          {notice ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              {notice}
            </div>
          ) : null}

          {items.length === 0 ? (
            <p className="py-4 text-sm text-zinc-500">
              No timeline milestones yet. The portal hides the timeline section when empty.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-200">
              {items.map((item) => (
                <li key={item.id} className="py-3">
                  {editingId === item.id ? (
                    <div className="flex flex-wrap items-end gap-2">
                      <div className="min-w-44 flex-1 space-y-1">
                        <Label htmlFor={`edit-client-tl-label-${item.id}`}>Label</Label>
                        <Input
                          id={`edit-client-tl-label-${item.id}`}
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`edit-client-tl-date-${item.id}`}>Date</Label>
                        <Input
                          id={`edit-client-tl-date-${item.id}`}
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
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
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <div>
                        <span className="font-medium text-zinc-900">{item.label}</span>
                        <span className="ml-3 text-zinc-600">{formatIstDate(item.date)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditLabel(item.label);
                            setEditDate(item.date);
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
            Add milestone
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="client-tl-label">Milestone</Label>
              <Input
                id="client-tl-label"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. Launch walkthrough"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="client-tl-date">Date</Label>
              <div className="flex gap-2">
                <Input
                  id="client-tl-date"
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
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

      <Dialog open={recalcOpen} onOpenChange={setRecalcOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Recalculate timeline from start date?</DialogTitle>
            <DialogDescription>
              This replaces the current client milestones with fresh dates calculated from{" "}
              <strong>{formatIstDate(startDate)}</strong> using the Timeline template. Any manual
              edits or custom rows will be overwritten.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRecalcOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isRecalculating}
              onClick={() => void handleConfirmRecalculate()}
            >
              {isRecalculating ? "Recalculating..." : "Confirm recalculate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
