import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  inet,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export const fieldTypeEnum = pgEnum("field_type", [
  "text",
  "long_text",
  "date",
  "datetime",
  "number",
  "currency_inr",
  "email",
  "phone",
  "url",
]);

export const templateKindEnum = pgEnum("template_kind", [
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
]);

export const checklistSectionEnum = pgEnum("checklist_section", ["first_hour", "first_week"]);

export const clientStatusEnum = pgEnum("client_status", ["onboarding", "active", "archived"]);

export const actorTypeEnum = pgEnum("actor_type", ["user", "client", "system"]);

export const settings = pgTable("settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyName: text("company_name").notNull().default("Your Company"),
  logoDataUrl: text("logo_data_url"),
  brandColor: text("brand_color").notNull().default("#2563eb"),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  address: text("address"),
  defaultBookingUrl: text("default_booking_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const fieldDefinition = pgTable("field_definition", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: text("key").notNull().unique(),
  label: text("label").notNull(),
  type: fieldTypeEnum("type").notNull(),
  required: boolean("required").notNull().default(false),
  defaultValue: text("default_value"),
  system: boolean("system").notNull().default(false),
  sort: integer("sort").notNull().default(0),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const template = pgTable("template", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  kind: templateKindEnum("kind").notNull(),
  content: jsonb("content").$type<Record<string, unknown>>().notNull(),
  autoCreate: boolean("auto_create").notNull().default(true),
  defaultShowInPortal: boolean("default_show_in_portal").notNull().default(false),
  sort: integer("sort").notNull().default(0),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const checklistTemplateItem = pgTable("checklist_template_item", {
  id: uuid("id").defaultRandom().primaryKey(),
  section: checklistSectionEnum("section").notNull(),
  groupLabel: text("group_label").notNull(),
  label: text("label").notNull(),
  dueOffsetMinutes: integer("due_offset_minutes").notNull(),
  templateId: uuid("template_id").references(() => template.id, { onDelete: "set null" }),
  marker: text("marker"),
  sort: integer("sort").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const timelineTemplateItem = pgTable(
  "timeline_template_item",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    label: text("label").notNull(),
    dayOffset: integer("day_offset").notNull(),
    sort: integer("sort").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [check("timeline_template_item_day_offset_check", sql`${table.dayOffset} >= 0`)],
);

export const client = pgTable(
  "client",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    status: clientStatusEnum("status").notNull().default("onboarding"),
    saidYesAt: timestamp("said_yes_at", { withTimezone: true }).notNull(),
    startDate: date("start_date").notNull(),
    fieldValues: jsonb("field_values").$type<Record<string, string>>().notNull(),
    clientName: text("client_name").notNull(),
    projectName: text("project_name").notNull(),
    portalToken: text("portal_token").notNull().unique(),
    portalPinHash: text("portal_pin_hash").notNull(),
    portalEnabled: boolean("portal_enabled").notNull().default(true),
    pinFailedCount: integer("pin_failed_count").notNull().default(0),
    pinLockedUntil: timestamp("pin_locked_until", { withTimezone: true }),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("client_status_idx").on(table.status)],
);

export const clientDocument = pgTable(
  "client_document",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => client.id, { onDelete: "cascade" }),
    templateId: uuid("template_id").references(() => template.id, { onDelete: "set null" }),
    kind: templateKindEnum("kind").notNull(),
    title: text("title").notNull(),
    content: jsonb("content").$type<Record<string, unknown>>().notNull(),
    showInPortal: boolean("show_in_portal").notNull().default(false),
    lockedAt: timestamp("locked_at", { withTimezone: true }),
    updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("client_document_client_id_idx").on(table.clientId)],
);

export const agreementAcceptance = pgTable("agreement_acceptance", {
  id: uuid("id").defaultRandom().primaryKey(),
  clientDocumentId: uuid("client_document_id")
    .notNull()
    .unique()
    .references(() => clientDocument.id, { onDelete: "cascade" }),
  typedName: text("typed_name").notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }).defaultNow().notNull(),
  ip: inet("ip"),
  userAgent: text("user_agent"),
  contentSha256: text("content_sha256").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const clientChecklistItem = pgTable(
  "client_checklist_item",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => client.id, { onDelete: "cascade" }),
    section: checklistSectionEnum("section").notNull(),
    groupLabel: text("group_label").notNull(),
    label: text("label").notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    doneAt: timestamp("done_at", { withTimezone: true }),
    doneBy: text("done_by").references(() => user.id, { onDelete: "set null" }),
    documentId: uuid("document_id").references(() => clientDocument.id, { onDelete: "set null" }),
    marker: text("marker"),
    sort: integer("sort").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("client_checklist_item_client_id_idx").on(table.clientId),
    index("client_checklist_item_due_open_idx")
      .on(table.dueAt)
      .where(sql`${table.doneAt} is null`),
  ],
);

export const clientTimelineItem = pgTable(
  "client_timeline_item",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => client.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    date: date("date").notNull(),
    sort: integer("sort").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("client_timeline_item_client_id_idx").on(table.clientId)],
);

export const activityLog = pgTable(
  "activity_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: uuid("client_id").references(() => client.id, { onDelete: "set null" }),
    actorType: actorTypeEnum("actor_type").notNull(),
    actorUserId: text("actor_user_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: uuid("target_id"),
    meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
    at: timestamp("at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("activity_log_client_id_at_idx").on(table.clientId, table.at)],
);

export const templateRelations = relations(template, ({ many }) => ({
  checklistItems: many(checklistTemplateItem),
  clientDocuments: many(clientDocument),
}));

export const checklistTemplateItemRelations = relations(checklistTemplateItem, ({ one }) => ({
  template: one(template, {
    fields: [checklistTemplateItem.templateId],
    references: [template.id],
  }),
}));

export const clientRelations = relations(client, ({ one, many }) => ({
  creator: one(user, {
    fields: [client.createdBy],
    references: [user.id],
  }),
  documents: many(clientDocument),
  checklistItems: many(clientChecklistItem),
  timelineItems: many(clientTimelineItem),
  activityLogs: many(activityLog),
}));

export const clientDocumentRelations = relations(clientDocument, ({ one }) => ({
  client: one(client, {
    fields: [clientDocument.clientId],
    references: [client.id],
  }),
  template: one(template, {
    fields: [clientDocument.templateId],
    references: [template.id],
  }),
  acceptance: one(agreementAcceptance, {
    fields: [clientDocument.id],
    references: [agreementAcceptance.clientDocumentId],
  }),
}));

export const agreementAcceptanceRelations = relations(agreementAcceptance, ({ one }) => ({
  document: one(clientDocument, {
    fields: [agreementAcceptance.clientDocumentId],
    references: [clientDocument.id],
  }),
}));

export const clientChecklistItemRelations = relations(clientChecklistItem, ({ one }) => ({
  client: one(client, {
    fields: [clientChecklistItem.clientId],
    references: [client.id],
  }),
  document: one(clientDocument, {
    fields: [clientChecklistItem.documentId],
    references: [clientDocument.id],
  }),
}));

export const clientTimelineItemRelations = relations(clientTimelineItem, ({ one }) => ({
  client: one(client, {
    fields: [clientTimelineItem.clientId],
    references: [client.id],
  }),
}));

export const activityLogRelations = relations(activityLog, ({ one }) => ({
  client: one(client, {
    fields: [activityLog.clientId],
    references: [client.id],
  }),
  actorUser: one(user, {
    fields: [activityLog.actorUserId],
    references: [user.id],
  }),
}));
