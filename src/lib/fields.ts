import { z } from "zod";

export const FIELD_KEY_REGEX = /^[a-z][a-z0-9_]{1,40}$/;

export const FIELD_TYPES = [
  "text",
  "long_text",
  "date",
  "datetime",
  "number",
  "currency_inr",
  "email",
  "phone",
  "url",
] as const;

export type FieldTypeValue = (typeof FIELD_TYPES)[number];

export const FIELD_TYPE_LABELS: Record<FieldTypeValue, string> = {
  text: "Short text",
  long_text: "Long text",
  date: "Date",
  datetime: "Date & time",
  number: "Number",
  currency_inr: "Currency (₹ INR)",
  email: "Email",
  phone: "Phone",
  url: "URL",
};

export const fieldKeySchema = z
  .string()
  .trim()
  .regex(
    FIELD_KEY_REGEX,
    "Key must start with a lowercase letter and contain only lowercase letters, numbers, and underscores (2–41 chars).",
  );

const optionalDefaultSchema = z
  .string()
  .trim()
  .max(500)
  .optional()
  .nullable()
  .transform((val) => (val && val.length > 0 ? val : null));

export const createFieldSchema = z.object({
  key: fieldKeySchema,
  label: z.string().trim().min(1, "Label is required.").max(80),
  type: z.enum(FIELD_TYPES),
  required: z.boolean().default(false),
  defaultValue: optionalDefaultSchema,
});

export const updateFieldSchema = z.object({
  id: z.string().uuid("Invalid field id."),
  label: z.string().trim().min(1, "Label is required.").max(80),
  type: z.enum(FIELD_TYPES).optional(),
  required: z.boolean().optional(),
  defaultValue: optionalDefaultSchema.optional(),
});

export const archiveFieldSchema = z.object({
  id: z.string().uuid("Invalid field id."),
  archived: z.boolean(),
});

export const reorderFieldsSchema = z.object({
  orderedIds: z.array(z.string().uuid("Invalid field id.")).min(1),
});

export type CreateFieldInput = z.infer<typeof createFieldSchema>;
export type UpdateFieldInput = z.infer<typeof updateFieldSchema>;
export type ArchiveFieldInput = z.infer<typeof archiveFieldSchema>;
export type ReorderFieldsInput = z.infer<typeof reorderFieldsSchema>;
