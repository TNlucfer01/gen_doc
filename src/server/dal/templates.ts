import "server-only";

import { asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, withTransaction } from "@/db";
import { template } from "@/db/app-schema";
import type {
  ArchiveTemplateInput,
  CreateTemplateInput,
  DuplicateTemplateInput,
  ReorderTemplatesInput,
  UpdateTemplateInput,
} from "@/lib/templates";
import { createEmptyDoc, sanitizeTiptapDoc } from "@/lib/tiptap/schema";
import { DalError, requireDalFounderSession } from "./_auth";
import { logActivity } from "./activity";
import { toTemplateDto, type TemplateDto } from "./dto";

const uuidSchema = z.string().uuid();

export async function listTemplates(includeArchived = true): Promise<TemplateDto[]> {
  await requireDalFounderSession();

  const rows = includeArchived
    ? await db.select().from(template).orderBy(asc(template.sort), asc(template.name))
    : await db
        .select()
        .from(template)
        .where(isNull(template.archivedAt))
        .orderBy(asc(template.sort), asc(template.name));

  return rows.map(toTemplateDto);
}

export async function getTemplateById(id: string): Promise<TemplateDto | null> {
  await requireDalFounderSession();

  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success) {
    return null;
  }

  const [row] = await db.select().from(template).where(eq(template.id, parsed.data)).limit(1);
  return row ? toTemplateDto(row) : null;
}

export async function createTemplate(input: CreateTemplateInput): Promise<TemplateDto> {
  const session = await requireDalFounderSession();

  const allRows = await db.select({ sort: template.sort }).from(template);
  const maxSort = allRows.reduce((max, row) => Math.max(max, row.sort), 0);
  const sanitizedContent = sanitizeTiptapDoc(input.content ?? createEmptyDoc());

  const [created] = await db
    .insert(template)
    .values({
      name: input.name,
      kind: input.kind,
      content: sanitizedContent as unknown as Record<string, unknown>,
      autoCreate: input.autoCreate,
      defaultShowInPortal: input.defaultShowInPortal,
      sort: maxSort + 10,
    })
    .returning();

  if (!created) {
    throw new DalError("CONFLICT", "Failed to create template.");
  }

  await logActivity({
    actorType: "user",
    actorUserId: session.user.id,
    action: "template.created",
    targetType: "template",
    targetId: created.id,
    meta: { name: created.name, kind: created.kind },
  });

  return toTemplateDto(created);
}

export async function updateTemplate(input: UpdateTemplateInput): Promise<TemplateDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db.select().from(template).where(eq(template.id, input.id)).limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Template not found.");
  }

  const nextContent =
    input.content !== undefined
      ? (sanitizeTiptapDoc(input.content) as unknown as Record<string, unknown>)
      : existing.content;

  const [updated] = await db
    .update(template)
    .set({
      name: input.name ?? existing.name,
      kind: input.kind ?? existing.kind,
      content: nextContent,
      autoCreate: input.autoCreate ?? existing.autoCreate,
      defaultShowInPortal: input.defaultShowInPortal ?? existing.defaultShowInPortal,
    })
    .where(eq(template.id, existing.id))
    .returning();

  if (!updated) {
    throw new DalError("CONFLICT", "Failed to update template.");
  }

  await logActivity({
    actorType: "user",
    actorUserId: session.user.id,
    action: "template.updated",
    targetType: "template",
    targetId: updated.id,
    meta: { name: updated.name, kind: updated.kind },
  });

  return toTemplateDto(updated);
}

export async function duplicateTemplate(input: DuplicateTemplateInput): Promise<TemplateDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db.select().from(template).where(eq(template.id, input.id)).limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Template not found.");
  }

  const allRows = await db.select({ sort: template.sort }).from(template);
  const maxSort = allRows.reduce((max, row) => Math.max(max, row.sort), 0);

  const suffix = " (Copy)";
  const maxBaseLength = 120 - suffix.length;
  const baseName =
    existing.name.length > maxBaseLength ? existing.name.slice(0, maxBaseLength) : existing.name;

  const [created] = await db
    .insert(template)
    .values({
      name: `${baseName}${suffix}`,
      kind: existing.kind,
      content: sanitizeTiptapDoc(existing.content) as unknown as Record<string, unknown>,
      autoCreate: existing.autoCreate,
      defaultShowInPortal: existing.defaultShowInPortal,
      sort: maxSort + 10,
      archivedAt: null,
    })
    .returning();

  if (!created) {
    throw new DalError("CONFLICT", "Failed to duplicate template.");
  }

  await logActivity({
    actorType: "user",
    actorUserId: session.user.id,
    action: "template.duplicated",
    targetType: "template",
    targetId: created.id,
    meta: { sourceId: existing.id, name: created.name },
  });

  return toTemplateDto(created);
}

export async function archiveTemplate(input: ArchiveTemplateInput): Promise<TemplateDto> {
  const session = await requireDalFounderSession();

  const [existing] = await db.select().from(template).where(eq(template.id, input.id)).limit(1);

  if (!existing) {
    throw new DalError("NOT_FOUND", "Template not found.");
  }

  const [updated] = await db
    .update(template)
    .set({ archivedAt: input.archived ? new Date() : null })
    .where(eq(template.id, existing.id))
    .returning();

  if (!updated) {
    throw new DalError("CONFLICT", "Failed to update template archive status.");
  }

  await logActivity({
    actorType: "user",
    actorUserId: session.user.id,
    action: input.archived ? "template.archived" : "template.restored",
    targetType: "template",
    targetId: updated.id,
    meta: { name: updated.name },
  });

  return toTemplateDto(updated);
}

export async function reorderTemplates(input: ReorderTemplatesInput): Promise<TemplateDto[]> {
  const session = await requireDalFounderSession();

  await withTransaction(async (tx) => {
    for (let index = 0; index < input.orderedIds.length; index++) {
      const id = input.orderedIds[index];
      if (!id) continue;
      await tx
        .update(template)
        .set({ sort: (index + 1) * 10 })
        .where(eq(template.id, id));
    }

    await logActivity(
      {
        actorType: "user",
        actorUserId: session.user.id,
        action: "template.reordered",
        targetType: "template",
      },
      tx,
    );
  });

  return listTemplates(true);
}
