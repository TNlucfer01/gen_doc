import "server-only";

import { asc, eq, isNull } from "drizzle-orm";
import { db, withTransaction } from "@/db";
import { fieldDefinition } from "@/db/app-schema";
import type {
  ArchiveFieldInput,
  CreateFieldInput,
  ReorderFieldsInput,
  UpdateFieldInput,
} from "@/lib/fields";
import { DalError, requireDalFounderSession } from "./_auth";
import { logActivity } from "./activity";
import { toFieldDefinitionDto, type FieldDefinitionDto } from "./dto";

export async function listFields(includeArchived = true): Promise<FieldDefinitionDto[]> {
  await requireDalFounderSession();

  const rows = includeArchived
    ? await db
        .select()
        .from(fieldDefinition)
        .orderBy(asc(fieldDefinition.sort), asc(fieldDefinition.key))
    : await db
        .select()
        .from(fieldDefinition)
        .where(isNull(fieldDefinition.archivedAt))
        .orderBy(asc(fieldDefinition.sort), asc(fieldDefinition.key));

  return rows.map(toFieldDefinitionDto);
}

export async function createField(input: CreateFieldInput): Promise<FieldDefinitionDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select({ id: fieldDefinition.id })
    .from(fieldDefinition)
    .where(eq(fieldDefinition.key, input.key))
    .limit(1);

  if (existing) {
    throw new DalError("CONFLICT", `A field with key "${input.key}" already exists.`, {
      key: [`Key "${input.key}" is already in use.`],
    });
  }

  const allRows = await db.select({ sort: fieldDefinition.sort }).from(fieldDefinition);
  const maxSort = allRows.reduce((max, row) => Math.max(max, row.sort), 0);

  const [created] = await db
    .insert(fieldDefinition)
    .values({
      key: input.key,
      label: input.label,
      type: input.type,
      required: input.required,
      defaultValue: input.defaultValue,
      system: false,
      sort: maxSort + 10,
    })
    .returning();

  if (!created) {
    throw new DalError("CONFLICT", "Failed to create field.");
  }

  await logActivity({
    actorType: "user",
    actorUserId: session.user.id,
    action: "field.created",
    targetType: "field_definition",
    targetId: created.id,
    meta: { key: created.key },
  });

  return toFieldDefinitionDto(created);
}

export async function updateField(input: UpdateFieldInput): Promise<FieldDefinitionDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select()
    .from(fieldDefinition)
    .where(eq(fieldDefinition.id, input.id))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Field not found.");
  }

  if (existing.system) {
    if (
      (input.type !== undefined && input.type !== existing.type) ||
      (input.required !== undefined && input.required !== existing.required)
    ) {
      throw new DalError("FORBIDDEN", "System fields only allow editing the label.");
    }
  }

  const [updated] = await db
    .update(fieldDefinition)
    .set(
      existing.system
        ? { label: input.label }
        : {
            label: input.label,
            type: input.type ?? existing.type,
            required: input.required ?? existing.required,
            defaultValue: input.defaultValue ?? existing.defaultValue,
          },
    )
    .where(eq(fieldDefinition.id, existing.id))
    .returning();

  if (!updated) {
    throw new DalError("CONFLICT", "Failed to update field.");
  }

  await logActivity({
    actorType: "user",
    actorUserId: session.user.id,
    action: "field.updated",
    targetType: "field_definition",
    targetId: updated.id,
    meta: { key: updated.key },
  });

  return toFieldDefinitionDto(updated);
}

export async function archiveField(input: ArchiveFieldInput): Promise<FieldDefinitionDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db
    .select()
    .from(fieldDefinition)
    .where(eq(fieldDefinition.id, input.id))
    .limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Field not found.");
  }

  if (existing.system) {
    throw new DalError("FORBIDDEN", "System fields cannot be archived.");
  }

  const [updated] = await db
    .update(fieldDefinition)
    .set({ archivedAt: input.archived ? new Date() : null })
    .where(eq(fieldDefinition.id, existing.id))
    .returning();

  if (!updated) {
    throw new DalError("CONFLICT", "Failed to update field archive status.");
  }

  await logActivity({
    actorType: "user",
    actorUserId: session.user.id,
    action: input.archived ? "field.archived" : "field.restored",
    targetType: "field_definition",
    targetId: updated.id,
    meta: { key: updated.key },
  });

  return toFieldDefinitionDto(updated);
}

export async function reorderFields(input: ReorderFieldsInput): Promise<FieldDefinitionDto[]> {
  const session = await requireDalFounderSession();

  await withTransaction(async (tx) => {
    for (let index = 0; index < input.orderedIds.length; index++) {
      const id = input.orderedIds[index];
      if (!id) continue;
      await tx
        .update(fieldDefinition)
        .set({ sort: (index + 1) * 10 })
        .where(eq(fieldDefinition.id, id));
    }

    await logActivity(
      {
        actorType: "user",
        actorUserId: session.user.id,
        action: "field.reordered",
        targetType: "field_definition",
      },
      tx,
    );
  });

  return listFields(true);
}
