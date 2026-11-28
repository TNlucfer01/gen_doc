import { db, type Database } from "../index";
import {
  checklistTemplateItem,
  fieldDefinition,
  settings,
  template,
  timelineTemplateItem,
} from "../app-schema";
import {
  STARTER_CHECKLIST_ITEMS,
  STARTER_FIELDS,
  STARTER_SETTINGS,
  STARTER_TEMPLATES,
  STARTER_TIMELINE_ITEMS,
} from "./starter-data";

export interface SeedResult {
  settingsInserted: number;
  fieldsInserted: number;
  templatesInserted: number;
  checklistItemsInserted: number;
  timelineItemsInserted: number;
}

/**
 * Seeds starter settings, fields, templates, checklist items, and timeline milestones.
 * Safe to run repeatedly: uses `onConflictDoNothing` so existing/edited rows are preserved.
 */
export async function seedStarterContent(database: Database = db): Promise<SeedResult> {
  const existingSettings = await database.select({ id: settings.id }).from(settings).limit(1);
  let settingsInserted = 0;
  if (existingSettings.length === 0) {
    const inserted = await database
      .insert(settings)
      .values({
        id: STARTER_SETTINGS.id,
        companyName: STARTER_SETTINGS.companyName,
        brandColor: STARTER_SETTINGS.brandColor,
      })
      .onConflictDoNothing()
      .returning({ id: settings.id });
    settingsInserted = inserted.length;
  }

  const insertedFields = await database
    .insert(fieldDefinition)
    .values(
      STARTER_FIELDS.map((field) => ({
        id: field.id,
        key: field.key,
        label: field.label,
        type: field.type,
        required: field.required,
        defaultValue: field.defaultValue,
        system: field.system,
        sort: field.sort,
      })),
    )
    .onConflictDoNothing({ target: fieldDefinition.key })
    .returning({ id: fieldDefinition.id });

  const insertedTemplates = await database
    .insert(template)
    .values(
      STARTER_TEMPLATES.map((tpl) => ({
        id: tpl.id,
        name: tpl.name,
        kind: tpl.kind,
        content: tpl.content as unknown as Record<string, unknown>,
        autoCreate: tpl.autoCreate,
        defaultShowInPortal: tpl.defaultShowInPortal,
        sort: tpl.sort,
      })),
    )
    .onConflictDoNothing({ target: template.id })
    .returning({ id: template.id });

  const insertedChecklist = await database
    .insert(checklistTemplateItem)
    .values(
      STARTER_CHECKLIST_ITEMS.map((item) => ({
        id: item.id,
        section: item.section,
        groupLabel: item.groupLabel,
        label: item.label,
        dueOffsetMinutes: item.dueOffsetMinutes,
        templateId: item.templateId,
        marker: item.marker ?? null,
        sort: item.sort,
      })),
    )
    .onConflictDoNothing({ target: checklistTemplateItem.id })
    .returning({ id: checklistTemplateItem.id });

  const insertedTimeline = await database
    .insert(timelineTemplateItem)
    .values(
      STARTER_TIMELINE_ITEMS.map((item) => ({
        id: item.id,
        label: item.label,
        dayOffset: item.dayOffset,
        sort: item.sort,
      })),
    )
    .onConflictDoNothing({ target: timelineTemplateItem.id })
    .returning({ id: timelineTemplateItem.id });

  return {
    settingsInserted,
    fieldsInserted: insertedFields.length,
    templatesInserted: insertedTemplates.length,
    checklistItemsInserted: insertedChecklist.length,
    timelineItemsInserted: insertedTimeline.length,
  };
}
