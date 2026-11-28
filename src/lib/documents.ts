import { z } from "zod";
import { tiptapDocSchema } from "@/lib/templates";

export const createDocumentFromTemplateSchema = z.object({
  clientId: z.string().uuid("Invalid client id."),
  templateId: z.string().uuid("Invalid template id."),
  title: z
    .string()
    .trim()
    .min(1, "Document title is required.")
    .max(160, "Document title must be 160 characters or fewer.")
    .optional(),
  showInPortal: z.boolean().optional(),
});

export const updateClientDocumentSchema = z.object({
  id: z.string().uuid("Invalid document id."),
  title: z
    .string()
    .trim()
    .min(1, "Document title is required.")
    .max(160, "Document title must be 160 characters or fewer.")
    .optional(),
  content: tiptapDocSchema.optional(),
});

export const toggleDocumentPortalVisibilitySchema = z.object({
  id: z.string().uuid("Invalid document id."),
  showInPortal: z.boolean(),
});

export const deleteClientDocumentSchema = z.object({
  id: z.string().uuid("Invalid document id."),
});

export const recordDocumentExportSchema = z.object({
  id: z.string().uuid("Invalid document id."),
  format: z.enum(["text"]),
});

export type CreateDocumentFromTemplateInput = z.infer<typeof createDocumentFromTemplateSchema>;
export type UpdateClientDocumentInput = z.infer<typeof updateClientDocumentSchema>;
export type ToggleDocumentPortalVisibilityInput = z.infer<
  typeof toggleDocumentPortalVisibilitySchema
>;
export type DeleteClientDocumentInput = z.infer<typeof deleteClientDocumentSchema>;
export type RecordDocumentExportInput = z.infer<typeof recordDocumentExportSchema>;
