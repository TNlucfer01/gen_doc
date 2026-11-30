import { describe, expect, it, vi } from "vitest";
import { seedStarterContent } from "@/db/seed";
import {
  STARTER_CHECKLIST_ITEMS,
  STARTER_FIELDS,
  STARTER_TEMPLATES,
  STARTER_TIMELINE_ITEMS,
} from "@/db/seed/starter-data";
import { extractFieldKeys, validateTiptapDoc } from "@/lib/tiptap/schema";
import { TEMPLATE_KINDS } from "@/lib/templates";

describe("starter seed data (T-M2-08 / TC-F09-05)", () => {
  it("contains all required system and starter fields", () => {
    const keys = STARTER_FIELDS.map((field) => field.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toEqual(
      expect.arrayContaining([
        "client_name",
        "project_name",
        "said_yes_at",
        "start_date",
        "portal_link",
        "scope",
        "fee_total",
        "deposit_amount",
        "invoice_number",
        "invoice_date",
        "gst_details",
        "bank_upi_details",
        "booking_link",
        "call_time",
        "assets_needed",
      ]),
    );
  });

  it("contains all 12 starter templates with valid Tiptap documents and known fields", () => {
    expect(STARTER_TEMPLATES).toHaveLength(12);
    const fieldKeySet = new Set(STARTER_FIELDS.map((field) => field.key));

    for (const tpl of STARTER_TEMPLATES) {
      expect(TEMPLATE_KINDS).toContain(tpl.kind);
      const validated = validateTiptapDoc(tpl.content);
      expect(validated.ok, `Template "${tpl.name}" failed validation`).toBe(true);

      const usedKeys = extractFieldKeys(tpl.content);
      for (const key of usedKeys) {
        if (key === "timeline") continue;
        expect(fieldKeySet.has(key), `Template "${tpl.name}" references unknown key "${key}"`).toBe(
          true,
        );
      }
    }

    const names = STARTER_TEMPLATES.map((tpl) => tpl.name);
    expect(names).toEqual(
      expect.arrayContaining([
        "Service Agreement",
        "Deposit Invoice",
        "Welcome Document",
        "Client Portal Welcome",
        "Booking Message",
        "Call Confirmation Message",
        "Strategy Call Agenda & Discovery Questions",
        "Strategy Call Notes",
        "Recap Message",
        "Project Plan & First Milestone",
        "Asset & Access Request Message",
        "Progress Update",
      ]),
    );
  });

  it("includes master-doc checklist items with marker hints and timeline defaults", () => {
    expect(STARTER_CHECKLIST_ITEMS).toHaveLength(21);
    const templateIds = new Set(STARTER_TEMPLATES.map((tpl) => tpl.id));
    for (const item of STARTER_CHECKLIST_ITEMS) {
      if (item.templateId) {
        expect(templateIds.has(item.templateId)).toBe(true);
      }
    }

    expect(STARTER_CHECKLIST_ITEMS.find((item) => item.marker === "agreement_signed")?.label).toBe(
      "Receive the signed copy",
    );
    expect(STARTER_CHECKLIST_ITEMS.find((item) => item.marker === "deposit_paid")?.label).toBe(
      "Confirm the deposit is paid",
    );

    expect(STARTER_TIMELINE_ITEMS).toHaveLength(4);
    expect(STARTER_TIMELINE_ITEMS.every((item) => item.dayOffset >= 0)).toBe(true);
  });

  it("runs seedStarterContent idempotently without duplicating rows on conflict", async () => {
    let callCount = 0;

    function createMockDb(firstRun: boolean) {
      const insertChain = (rows: readonly unknown[]) => ({
        values: vi.fn(() => ({
          onConflictDoNothing: vi.fn(() => ({
            returning: vi.fn(async () => (firstRun ? rows.map((_, i) => ({ id: String(i) })) : [])),
          })),
        })),
      });

      const selects = [firstRun ? [] : [{ id: "existing-settings" }]];
      const inserts = [
        ...(firstRun ? [[{ id: "s1" }]] : []),
        STARTER_FIELDS,
        STARTER_TEMPLATES,
        STARTER_CHECKLIST_ITEMS,
        STARTER_TIMELINE_ITEMS,
      ];

      let selectIdx = 0;
      let insertIdx = 0;

      return {
        select: vi.fn(() => ({
          from: vi.fn(() => ({
            limit: vi.fn(async () => selects[selectIdx++] ?? []),
          })),
        })),
        insert: vi.fn(() => {
          callCount++;
          return insertChain(inserts[insertIdx++] ?? []);
        }),
      } as unknown as Parameters<typeof seedStarterContent>[0];
    }

    const first = await seedStarterContent(createMockDb(true));
    expect(first).toEqual({
      settingsInserted: 1,
      fieldsInserted: STARTER_FIELDS.length,
      templatesInserted: STARTER_TEMPLATES.length,
      checklistItemsInserted: STARTER_CHECKLIST_ITEMS.length,
      timelineItemsInserted: STARTER_TIMELINE_ITEMS.length,
    });

    const second = await seedStarterContent(createMockDb(false));
    expect(second).toEqual({
      settingsInserted: 0,
      fieldsInserted: 0,
      templatesInserted: 0,
      checklistItemsInserted: 0,
      timelineItemsInserted: 0,
    });
    expect(callCount).toBe(9);
  });
});
