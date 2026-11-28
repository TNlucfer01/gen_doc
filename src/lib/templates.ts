import { z } from "zod";
import {
  extractFieldKeys,
  sanitizeTiptapDoc,
  validateTiptapDoc,
  type TiptapDoc,
} from "@/lib/tiptap/schema";
import type { FieldDefinitionDto } from "@/server/dal/dto";

export const TEMPLATE_KINDS = [
  "agreement",
  "invoice",
  "welcome",
  "portal_intro",
  "strategy_agenda",
  "strategy_notes",
  "message",
  "project_plan",
  "progress_update",
  "other",
] as const;

export type TemplateKindValue = (typeof TEMPLATE_KINDS)[number];

export const TEMPLATE_KIND_LABELS: Record<TemplateKindValue, string> = {
  agreement: "Agreement",
  invoice: "Deposit Invoice",
  welcome: "Welcome Document",
  portal_intro: "Portal Intro",
  strategy_agenda: "Strategy Call Agenda",
  strategy_notes: "Strategy Call Notes",
  message: "Message",
  project_plan: "Project Plan",
  progress_update: "Progress Update",
  other: "Other",
};

export const TEMPLATE_KIND_DEFAULT_PORTAL: Record<TemplateKindValue, boolean> = {
  agreement: true,
  invoice: true,
  welcome: true,
  portal_intro: true,
  strategy_agenda: false,
  strategy_notes: false,
  message: false,
  project_plan: true,
  progress_update: true,
  other: false,
};

export const tiptapDocSchema = z
  .unknown()
  .superRefine((value, ctx) => {
    const result = validateTiptapDoc(value);
    if (!result.ok) {
      ctx.addIssue({
        code: "custom",
        message: result.message,
      });
    }
  })
  .transform((value): TiptapDoc => sanitizeTiptapDoc(value));

export const createTemplateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Template name is required.")
    .max(120, "Template name must be 120 characters or fewer."),
  kind: z.enum(TEMPLATE_KINDS),
  content: tiptapDocSchema.optional(),
  autoCreate: z.boolean().default(true),
  defaultShowInPortal: z.boolean().default(false),
});

export const updateTemplateSchema = z.object({
  id: z.string().uuid("Invalid template id."),
  name: z
    .string()
    .trim()
    .min(1, "Template name is required.")
    .max(120, "Template name must be 120 characters or fewer.")
    .optional(),
  kind: z.enum(TEMPLATE_KINDS).optional(),
  content: tiptapDocSchema.optional(),
  autoCreate: z.boolean().optional(),
  defaultShowInPortal: z.boolean().optional(),
});

export const duplicateTemplateSchema = z.object({
  id: z.string().uuid("Invalid template id."),
});

export const archiveTemplateSchema = z.object({
  id: z.string().uuid("Invalid template id."),
  archived: z.boolean(),
});

export const reorderTemplatesSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1),
});

export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>;
export type DuplicateTemplateInput = z.infer<typeof duplicateTemplateSchema>;
export type ArchiveTemplateInput = z.infer<typeof archiveTemplateSchema>;
export type ReorderTemplatesInput = z.infer<typeof reorderTemplatesSchema>;

export interface TemplateFieldWarning {
  key: string;
  label: string;
  reason: "unknown" | "archived";
}

export function findTemplateFieldWarnings(
  doc: TiptapDoc,
  fields: ReadonlyArray<Pick<FieldDefinitionDto, "key" | "label" | "archivedAt">>,
): TemplateFieldWarning[] {
  const byKey = new Map(fields.map((field) => [field.key, field]));
  const usedKeys = extractFieldKeys(doc);
  const warnings: TemplateFieldWarning[] = [];

  for (const key of usedKeys) {
    if (key === "timeline") {
      continue;
    }
    const field = byKey.get(key);
    if (!field) {
      warnings.push({ key, label: key, reason: "unknown" });
    } else if (field.archivedAt !== null) {
      warnings.push({ key, label: field.label, reason: "archived" });
    }
  }

  return warnings;
}

export function buildSampleFieldLabel(
  key: string,
  fieldsByKey: ReadonlyMap<
    string,
    Pick<FieldDefinitionDto, "key" | "label" | "defaultValue" | "type">
  >,
): string {
  if (key === "timeline") {
    return "Day 0 Kickoff · Day 3 Milestone 1 · Day 7 First Update";
  }
  const field = fieldsByKey.get(key);
  if (!field) {
    return `[${key}]`;
  }
  if (field.defaultValue && field.defaultValue.trim().length > 0) {
    return field.defaultValue;
  }
  switch (field.type) {
    case "currency_inr":
      return "₹25,000";
    case "date":
      return "01 Dec 2026";
    case "datetime":
      return "01 Dec 2026, 4:00 PM IST";
    case "email":
      return "client@example.com";
    case "phone":
      return "+91 98765 43210";
    case "url":
      return "https://example.com";
    case "number":
      return "1";
    default:
      return `Sample ${field.label}`;
  }
}
