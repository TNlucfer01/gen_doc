import { z } from "zod";
import { parseDateValue } from "@/lib/time";
import { isSafeHref } from "@/lib/tiptap/schema";
import type { FieldDefinitionDto } from "@/server/dal/dto";

export const CLIENT_STATUSES = ["onboarding", "active", "archived"] as const;
export type ClientStatusValue = (typeof CLIENT_STATUSES)[number];

export const CLIENT_STATUS_LABELS: Record<ClientStatusValue, string> = {
  onboarding: "Onboarding",
  active: "Active",
  archived: "Archived",
};

export const CORE_SYSTEM_FIELD_KEYS = new Set<string>([
  "client_name",
  "project_name",
  "said_yes_at",
  "start_date",
  "portal_link",
]);

export const createClientInputSchema = z.object({
  clientName: z
    .string()
    .trim()
    .min(1, "Client name is required.")
    .max(120, "Client name must be 120 characters or fewer."),
  projectName: z
    .string()
    .trim()
    .min(1, "Project name is required.")
    .max(120, "Project name must be 120 characters or fewer."),
  saidYesAt: z.string().trim().min(1, "Said yes date & time is required."),
  startDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must use YYYY-MM-DD format."),
  fieldValues: z.record(z.string(), z.string().max(5000)).default({}),
});

export type CreateClientInput = z.infer<typeof createClientInputSchema>;

const EMAIL_SIMPLE_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NUMERIC_SIMPLE_REGEX = /^-?\d+(?:\.\d{1,4})?$/;

export function validateDynamicClientFields(
  values: Record<string, string | undefined>,
  fields: ReadonlyArray<
    Pick<FieldDefinitionDto, "key" | "label" | "type" | "required" | "archivedAt">
  >,
): { ok: true } | { ok: false; fieldErrors: Record<string, string[]> } {
  const fieldErrors: Record<string, string[]> = {};

  for (const field of fields) {
    if (field.archivedAt !== null || CORE_SYSTEM_FIELD_KEYS.has(field.key)) {
      continue;
    }

    const raw = values[field.key]?.trim() ?? "";

    if (field.required && !raw) {
      fieldErrors[field.key] = [`${field.label} is required.`];
      continue;
    }

    if (!raw) {
      continue;
    }

    switch (field.type) {
      case "email":
        if (!EMAIL_SIMPLE_REGEX.test(raw)) {
          fieldErrors[field.key] = [`${field.label} must be a valid email address.`];
        }
        break;
      case "url":
        if (!isSafeHref(raw) || (!raw.startsWith("http://") && !raw.startsWith("https://"))) {
          fieldErrors[field.key] = [`${field.label} must be a valid http(s) URL.`];
        }
        break;
      case "currency_inr": {
        const cleaned = raw.replace(/[₹,\s]/g, "");
        if (!NUMERIC_SIMPLE_REGEX.test(cleaned)) {
          fieldErrors[field.key] = [`${field.label} must be a valid amount in ₹.`];
        }
        break;
      }
      case "number": {
        const cleaned = raw.replace(/[,\s]/g, "");
        if (!NUMERIC_SIMPLE_REGEX.test(cleaned)) {
          fieldErrors[field.key] = [`${field.label} must be a valid number.`];
        }
        break;
      }
      case "date":
      case "datetime":
        if (!parseDateValue(raw)) {
          fieldErrors[field.key] = [`${field.label} must be a valid date.`];
        }
        break;
      default:
        break;
    }
  }

  return Object.keys(fieldErrors).length === 0 ? { ok: true } : { ok: false, fieldErrors };
}

export const updateClientFieldsSchema = z.object({
  id: z.string().uuid("Invalid client id."),
  clientName: z
    .string()
    .trim()
    .min(1, "Client name is required.")
    .max(120, "Client name must be 120 characters or fewer."),
  projectName: z
    .string()
    .trim()
    .min(1, "Project name is required.")
    .max(120, "Project name must be 120 characters or fewer."),
  saidYesAt: z.string().trim().min(1, "Said yes date & time is required."),
  startDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must use YYYY-MM-DD format."),
  fieldValues: z.record(z.string(), z.string().max(5000)).default({}),
  refillMissingMarkers: z.boolean().default(false),
});

export const refillClientMarkersSchema = z.object({
  id: z.string().uuid("Invalid client id."),
});

export const updateClientStatusSchema = z.object({
  id: z.string().uuid("Invalid client id."),
  status: z.enum(CLIENT_STATUSES),
});

export const deleteClientSchema = z.object({
  id: z.string().uuid("Invalid client id."),
  confirmName: z.string().trim().min(1, "Please type the client name to confirm deletion."),
});

export const toggleClientPortalSchema = z.object({
  id: z.string().uuid("Invalid client id."),
  enabled: z.boolean(),
});

export const resetClientPortalPinSchema = z.object({
  id: z.string().uuid("Invalid client id."),
});

export type UpdateClientFieldsInput = z.infer<typeof updateClientFieldsSchema>;
export type RefillClientMarkersInput = z.infer<typeof refillClientMarkersSchema>;
export type UpdateClientStatusInput = z.infer<typeof updateClientStatusSchema>;
export type DeleteClientInput = z.infer<typeof deleteClientSchema>;
export type ToggleClientPortalInput = z.infer<typeof toggleClientPortalSchema>;
export type ResetClientPortalPinInput = z.infer<typeof resetClientPortalPinSchema>;

export function countMissingClientFieldValues(
  fieldValues: Record<string, string | undefined>,
  fields: ReadonlyArray<Pick<FieldDefinitionDto, "key" | "label" | "archivedAt">>,
): Array<{ key: string; label: string }> {
  const missing: Array<{ key: string; label: string }> = [];
  for (const field of fields) {
    if (field.archivedAt !== null || CORE_SYSTEM_FIELD_KEYS.has(field.key)) {
      continue;
    }
    const raw = fieldValues[field.key]?.trim() ?? "";
    if (!raw) {
      missing.push({ key: field.key, label: field.label });
    }
  }
  return missing;
}

export function extractDuplicateClientFieldValues(
  sourceFieldValues: Record<string, string | undefined>,
  fields: ReadonlyArray<Pick<FieldDefinitionDto, "key" | "archivedAt">>,
): Record<string, string> {
  const duplicated: Record<string, string> = {};
  for (const field of fields) {
    if (field.archivedAt !== null || CORE_SYSTEM_FIELD_KEYS.has(field.key)) {
      continue;
    }
    const existing = sourceFieldValues[field.key];
    if (typeof existing === "string" && existing.length > 0) {
      duplicated[field.key] = existing;
    }
  }
  return duplicated;
}

export function resolveAppBaseUrl(requestOrigin?: string | null): string {
  const candidate =
    process.env.BETTER_AUTH_URL ??
    process.env.URL ??
    process.env.DEPLOY_PRIME_URL ??
    requestOrigin ??
    "http://localhost:3000";
  return candidate.replace(/\/+$/, "");
}
