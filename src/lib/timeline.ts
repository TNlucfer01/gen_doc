import { z } from "zod";
import { parseDateValue } from "@/lib/time";

const isoDateStringSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
  .refine((value) => parseDateValue(value) !== null, "Please enter a valid calendar date.");

export const createTimelineTemplateItemSchema = z.object({
  label: z.string().trim().min(1, "Milestone label is required.").max(120),
  dayOffset: z.number().int().min(0, "Day offset must be 0 or greater.").max(3650),
});

export const updateTimelineTemplateItemSchema = z.object({
  id: z.string().uuid("Invalid timeline template item id."),
  label: z.string().trim().min(1, "Milestone label is required.").max(120).optional(),
  dayOffset: z.number().int().min(0, "Day offset must be 0 or greater.").max(3650).optional(),
});

export const deleteTimelineTemplateItemSchema = z.object({
  id: z.string().uuid("Invalid timeline template item id."),
});

export const reorderTimelineTemplateItemsSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1),
});

export const createClientTimelineItemSchema = z.object({
  clientId: z.string().uuid("Invalid client id."),
  label: z.string().trim().min(1, "Milestone label is required.").max(120),
  date: isoDateStringSchema,
});

export const updateClientTimelineItemSchema = z.object({
  id: z.string().uuid("Invalid timeline item id."),
  label: z.string().trim().min(1, "Milestone label is required.").max(120),
  date: isoDateStringSchema,
});

export const deleteClientTimelineItemSchema = z.object({
  id: z.string().uuid("Invalid timeline item id."),
});

export const recalculateClientTimelineSchema = z.object({
  clientId: z.string().uuid("Invalid client id."),
});

export type CreateTimelineTemplateItemInput = z.infer<typeof createTimelineTemplateItemSchema>;
export type UpdateTimelineTemplateItemInput = z.infer<typeof updateTimelineTemplateItemSchema>;
export type DeleteTimelineTemplateItemInput = z.infer<typeof deleteTimelineTemplateItemSchema>;
export type ReorderTimelineTemplateItemsInput = z.infer<typeof reorderTimelineTemplateItemsSchema>;
export type CreateClientTimelineItemInput = z.infer<typeof createClientTimelineItemSchema>;
export type UpdateClientTimelineItemInput = z.infer<typeof updateClientTimelineItemSchema>;
export type DeleteClientTimelineItemInput = z.infer<typeof deleteClientTimelineItemSchema>;
export type RecalculateClientTimelineInput = z.infer<typeof recalculateClientTimelineSchema>;
