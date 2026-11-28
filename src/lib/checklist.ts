import { z } from "zod";

export const CHECKLIST_SECTIONS = ["first_hour", "first_week"] as const;
export type ChecklistSectionValue = (typeof CHECKLIST_SECTIONS)[number];

export const CHECKLIST_SECTION_LABELS: Record<ChecklistSectionValue, string> = {
  first_hour: "First hour",
  first_week: "First week",
};

export const CHECKLIST_MARKERS = ["agreement_signed", "deposit_paid"] as const;
export type ChecklistMarkerValue = (typeof CHECKLIST_MARKERS)[number];

export const CHECKLIST_MARKER_LABELS: Record<ChecklistMarkerValue, string> = {
  agreement_signed: "Agreement signed (auto-tick on acceptance)",
  deposit_paid: "Deposit paid (dashboard badge)",
};

const optionalUuidSchema = z
  .string()
  .uuid()
  .nullable()
  .transform((val) => val ?? null)
  .optional();

const optionalMarkerSchema = z
  .enum(CHECKLIST_MARKERS)
  .nullable()
  .transform((val) => val ?? null)
  .optional();

export const createChecklistTemplateItemSchema = z.object({
  section: z.enum(CHECKLIST_SECTIONS),
  groupLabel: z.string().trim().min(1, "Group label is required.").max(100),
  label: z.string().trim().min(1, "Item label is required.").max(240),
  dueOffsetMinutes: z.number().int().min(1).max(525600),
  templateId: optionalUuidSchema,
  marker: optionalMarkerSchema,
});

export const updateChecklistTemplateItemSchema = z.object({
  id: z.string().uuid("Invalid checklist item id."),
  section: z.enum(CHECKLIST_SECTIONS).optional(),
  groupLabel: z.string().trim().min(1, "Group label is required.").max(100).optional(),
  label: z.string().trim().min(1, "Item label is required.").max(240).optional(),
  dueOffsetMinutes: z.number().int().min(1).max(525600).optional(),
  templateId: optionalUuidSchema,
  marker: optionalMarkerSchema,
});

export const deleteChecklistTemplateItemSchema = z.object({
  id: z.string().uuid("Invalid checklist item id."),
});

export const reorderChecklistTemplateItemsSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1),
});

export const toggleClientChecklistItemSchema = z.object({
  id: z.string().uuid("Invalid checklist item id."),
  done: z.boolean(),
});

export const createClientChecklistItemSchema = z.object({
  clientId: z.string().uuid("Invalid client id."),
  section: z.enum(CHECKLIST_SECTIONS),
  groupLabel: z.string().trim().min(1, "Group label is required.").max(100),
  label: z.string().trim().min(1, "Item label is required.").max(240),
  dueOffsetMinutes: z.number().int().min(1).max(525600).optional(),
  documentId: optionalUuidSchema,
});

export const updateClientChecklistItemSchema = z.object({
  id: z.string().uuid("Invalid checklist item id."),
  section: z.enum(CHECKLIST_SECTIONS).optional(),
  groupLabel: z.string().trim().min(1, "Group label is required.").max(100).optional(),
  label: z.string().trim().min(1, "Item label is required.").max(240).optional(),
});

export const deleteClientChecklistItemSchema = z.object({
  id: z.string().uuid("Invalid checklist item id."),
});

export type CreateChecklistTemplateItemInput = z.infer<typeof createChecklistTemplateItemSchema>;
export type UpdateChecklistTemplateItemInput = z.infer<typeof updateChecklistTemplateItemSchema>;
export type DeleteChecklistTemplateItemInput = z.infer<typeof deleteChecklistTemplateItemSchema>;
export type ReorderChecklistTemplateItemsInput = z.infer<
  typeof reorderChecklistTemplateItemsSchema
>;
export type ToggleClientChecklistItemInput = z.infer<typeof toggleClientChecklistItemSchema>;
export type CreateClientChecklistItemInput = z.infer<typeof createClientChecklistItemSchema>;
export type UpdateClientChecklistItemInput = z.infer<typeof updateClientChecklistItemSchema>;
export type DeleteClientChecklistItemInput = z.infer<typeof deleteClientChecklistItemSchema>;
