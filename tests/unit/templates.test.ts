import { describe, expect, it } from "vitest";
import {
  TEMPLATE_KINDS,
  createTemplateSchema,
  findTemplateFieldWarnings,
  updateTemplateSchema,
} from "@/lib/templates";
import { createEmptyDoc, type TiptapDoc } from "@/lib/tiptap/schema";
import type { FieldDefinitionDto } from "@/server/dal/dto";

describe("templates validation & warnings", () => {
  it("supports every documented template kind", () => {
    expect(TEMPLATE_KINDS).toEqual([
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
  });

  it("validates create input and sanitizes Tiptap content", () => {
    const parsed = createTemplateSchema.safeParse({
      name: "  Welcome Guide  ",
      kind: "welcome",
      autoCreate: true,
      defaultShowInPortal: true,
      content: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "field", attrs: { key: "client_name" } }],
          },
        ],
      },
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.name).toBe("Welcome Guide");
      expect(parsed.data.kind).toBe("welcome");
    }
  });

  it("rejects empty template names and unsafe links inside Tiptap JSON", () => {
    const emptyName = createTemplateSchema.safeParse({
      name: "   ",
      kind: "message",
      content: createEmptyDoc(),
    });
    expect(emptyName.success).toBe(false);

    const badLink = updateTemplateSchema.safeParse({
      id: "11111111-1111-4111-8111-111111111111",
      content: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "Click",
                marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
              },
            ],
          },
        ],
      },
    });
    expect(badLink.success).toBe(false);
  });

  it("flags archived and unknown field keys while ignoring active fields and {{timeline}} (TC-F09-03)", () => {
    const doc: TiptapDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "field", attrs: { key: "client_name" } },
            { type: "field", attrs: { key: "legacy_field" } },
            { type: "field", attrs: { key: "deleted_key" } },
            { type: "field", attrs: { key: "timeline" } },
          ],
        },
      ],
    };

    const fields: FieldDefinitionDto[] = [
      {
        id: "f1",
        key: "client_name",
        label: "Client Name",
        type: "text",
        required: true,
        defaultValue: null,
        system: true,
        sort: 10,
        archivedAt: null,
      },
      {
        id: "f2",
        key: "legacy_field",
        label: "Legacy Field",
        type: "text",
        required: false,
        defaultValue: null,
        system: false,
        sort: 20,
        archivedAt: "2026-11-28T00:00:00.000Z",
      },
    ];

    expect(findTemplateFieldWarnings(doc, fields)).toEqual([
      { key: "legacy_field", label: "Legacy Field", reason: "archived" },
      { key: "deleted_key", label: "deleted_key", reason: "unknown" },
    ]);
  });
});
