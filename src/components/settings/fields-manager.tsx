"use client";

import { ArrowDown, ArrowUp, Lock } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  FIELD_TYPES,
  FIELD_TYPE_LABELS,
  createFieldSchema,
  type FieldTypeValue,
} from "@/lib/fields";
import {
  archiveFieldAction,
  createFieldAction,
  reorderFieldsAction,
  updateFieldAction,
} from "@/server/actions/fields";
import type { FieldDefinitionDto } from "@/server/dal/dto";

interface FieldsManagerProps {
  initialFields: FieldDefinitionDto[];
}

export function FieldsManager({ initialFields }: FieldsManagerProps) {
  const [fields, setFields] = useState<FieldDefinitionDto[]>(initialFields);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editType, setEditType] = useState<FieldTypeValue>("text");
  const [editRequired, setEditRequired] = useState(false);
  const [editDefaultValue, setEditDefaultValue] = useState("");

  const [newKey, setNewKey] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newType, setNewType] = useState<FieldTypeValue>("text");
  const [newRequired, setNewRequired] = useState(false);
  const [newDefaultValue, setNewDefaultValue] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function startEditing(field: FieldDefinitionDto) {
    setEditingId(field.id);
    setEditLabel(field.label);
    setEditType(field.type);
    setEditRequired(field.required);
    setEditDefaultValue(field.defaultValue ?? "");
    setListError(null);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = createFieldSchema.safeParse({
      key: newKey,
      label: newLabel,
      type: newType,
      required: newRequired,
      defaultValue: newDefaultValue || null,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Invalid field details.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createFieldAction(parsed.data);
      if (!result.ok) {
        const firstFieldError = Object.values(result.error.fieldErrors ?? {})[0]?.[0];
        setFormError(firstFieldError ?? result.error.message);
        return;
      }
      setFields((prev) => [...prev, result.data]);
      setNewKey("");
      setNewLabel("");
      setNewType("text");
      setNewRequired(false);
      setNewDefaultValue("");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSaveEdit(field: FieldDefinitionDto) {
    setListError(null);
    const result = await updateFieldAction(
      field.system
        ? { id: field.id, label: editLabel }
        : {
            id: field.id,
            label: editLabel,
            type: editType,
            required: editRequired,
            defaultValue: editDefaultValue || null,
          },
    );

    if (!result.ok) {
      setListError(result.error.message);
      return;
    }

    setFields((prev) => prev.map((item) => (item.id === field.id ? result.data : item)));
    setEditingId(null);
  }

  async function handleToggleArchive(field: FieldDefinitionDto) {
    setListError(null);
    const result = await archiveFieldAction({
      id: field.id,
      archived: !field.archivedAt,
    });
    if (!result.ok) {
      setListError(result.error.message);
      return;
    }
    setFields((prev) => prev.map((item) => (item.id === field.id ? result.data : item)));
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= fields.length) {
      return;
    }

    const next = [...fields];
    const current = next[index];
    const swapped = next[targetIndex];
    if (!current || !swapped) {
      return;
    }
    next[index] = swapped;
    next[targetIndex] = current;
    setFields(next);

    const result = await reorderFieldsAction({
      orderedIds: next.map((item) => item.id),
    });
    if (!result.ok) {
      setListError(result.error.message);
      return;
    }
    setFields(result.data);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add custom field</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="newFieldKey">Key (immutable)</Label>
              <Input
                id="newFieldKey"
                value={newKey}
                onChange={(event) => setNewKey(event.target.value)}
                placeholder="deposit_amount"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="newFieldLabel">Label</Label>
              <Input
                id="newFieldLabel"
                value={newLabel}
                onChange={(event) => setNewLabel(event.target.value)}
                placeholder="Deposit Amount"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="newFieldType">Type</Label>
              <select
                id="newFieldType"
                value={newType}
                onChange={(event) => setNewType(event.target.value as FieldTypeValue)}
                className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                {FIELD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {FIELD_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="newFieldDefault">Default value</Label>
              <Input
                id="newFieldDefault"
                value={newDefaultValue}
                onChange={(event) => setNewDefaultValue(event.target.value)}
                placeholder="Optional"
              />
            </div>

            <div className="flex items-center gap-2 sm:col-span-2">
              <Checkbox
                id="newFieldRequired"
                checked={newRequired}
                onCheckedChange={(checked) => setNewRequired(checked === true)}
              />
              <Label htmlFor="newFieldRequired">Required warning on new-client form</Label>
            </div>

            <div className="flex items-center justify-end sm:col-span-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Adding..." : "Add field"}
              </Button>
            </div>

            {formError ? (
              <p
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2 lg:col-span-4"
              >
                {formError}
              </p>
            ) : null}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Configured fields ({fields.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {listError ? (
            <p
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {listError}
            </p>
          ) : null}

          {fields.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No fields yet. Run `npm run db:seed` or add a custom field above.
            </p>
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border">
              {fields.map((field, index) => {
                const isEditing = editingId === field.id;
                return (
                  <div
                    key={field.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      {isEditing ? (
                        <div className="grid gap-2 sm:grid-cols-3">
                          <Input
                            aria-label={`Edit label for ${field.key}`}
                            value={editLabel}
                            onChange={(event) => setEditLabel(event.target.value)}
                          />
                          {!field.system ? (
                            <>
                              <select
                                aria-label={`Edit type for ${field.key}`}
                                value={editType}
                                onChange={(event) =>
                                  setEditType(event.target.value as FieldTypeValue)
                                }
                                className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm"
                              >
                                {FIELD_TYPES.map((type) => (
                                  <option key={type} value={type}>
                                    {FIELD_TYPE_LABELS[type]}
                                  </option>
                                ))}
                              </select>
                              <Input
                                aria-label={`Edit default for ${field.key}`}
                                value={editDefaultValue}
                                onChange={(event) => setEditDefaultValue(event.target.value)}
                                placeholder="Default value"
                              />
                            </>
                          ) : null}
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-zinc-900">{field.label}</span>
                            <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-700">
                              {`{{${field.key}}}`}
                            </code>
                            <Badge variant="secondary">{FIELD_TYPE_LABELS[field.type]}</Badge>
                            {field.system ? (
                              <Badge variant="outline" className="gap-1">
                                <Lock className="size-3" />
                                System
                              </Badge>
                            ) : null}
                            {field.required ? <Badge variant="outline">Required</Badge> : null}
                            {field.archivedAt ? (
                              <Badge variant="destructive">Archived</Badge>
                            ) : null}
                          </div>
                          {field.defaultValue ? (
                            <p className="text-xs text-muted-foreground">
                              Default: {field.defaultValue}
                            </p>
                          ) : null}
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Move ${field.key} up`}
                        disabled={index === 0}
                        onClick={() => handleMove(index, -1)}
                      >
                        <ArrowUp className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Move ${field.key} down`}
                        disabled={index === fields.length - 1}
                        onClick={() => handleMove(index, 1)}
                      >
                        <ArrowDown className="size-4" />
                      </Button>
                      {isEditing ? (
                        <>
                          <Button type="button" size="sm" onClick={() => handleSaveEdit(field)}>
                            Save
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => startEditing(field)}
                        >
                          Edit
                        </Button>
                      )}
                      {!field.system ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleArchive(field)}
                        >
                          {field.archivedAt ? "Restore" : "Archive"}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
