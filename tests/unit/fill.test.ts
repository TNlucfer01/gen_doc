import { describe, expect, it } from "vitest";
import {
  fillTemplateDoc,
  findPresentMissingMarkers,
  formatInrNumber,
  refillMissingMarkersInDoc,
  type FillFieldDefinition,
} from "@/lib/render/fill";
import { extractFieldKeys, type TiptapDoc } from "@/lib/tiptap/schema";

const testFields: FillFieldDefinition[] = [
  { key: "client_name", label: "Client Name", type: "text" },
  { key: "project_name", label: "Project Name", type: "text" },
  { key: "start_date", label: "Start Date", type: "date" },
  { key: "call_time", label: "Strategy Call Time", type: "datetime" },
  { key: "deposit_amount", label: "Deposit Amount", type: "currency_inr" },
  { key: "booking_link", label: "Booking Link", type: "url" },
  { key: "scope", label: "Scope of Work", type: "long_text" },
];

describe("lib/render/fill (T-M2-09 / TC-F09-06)", () => {
  it("formats INR values using Indian numbering", () => {
    expect(formatInrNumber("25000")).toBe("₹25,000");
    expect(formatInrNumber("123456")).toBe("₹1,23,456");
    expect(formatInrNumber("123456.5")).toBe("₹1,23,456.5");
  });

  it("replaces fields with formatted values, clickable URLs, multiline breaks, timeline block, and [Label] markers", () => {
    const templateDoc: TiptapDoc = {
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 1 },
          content: [{ type: "field", attrs: { key: "project_name" } }],
        },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Client: " },
            { type: "field", attrs: { key: "client_name" } },
            { type: "text", text: " · Deposit: " },
            { type: "field", attrs: { key: "deposit_amount" } },
          ],
        },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Start: " },
            { type: "field", attrs: { key: "start_date" } },
            { type: "text", text: " · Call: " },
            { type: "field", attrs: { key: "call_time" } },
          ],
        },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Book: " },
            { type: "field", attrs: { key: "booking_link" } },
          ],
        },
        {
          type: "paragraph",
          content: [{ type: "field", attrs: { key: "scope" } }],
        },
        {
          type: "paragraph",
          content: [{ type: "field", attrs: { key: "timeline" } }],
        },
      ],
    };

    const result = fillTemplateDoc(templateDoc, {
      fields: testFields,
      values: {
        client_name: "Acme India",
        project_name: "Portal Rebuild",
        deposit_amount: "123456",
        start_date: "2026-12-01",
        call_time: "", // missing
        booking_link: "https://calendar.app.google/demo",
        scope: "Line one\nLine two",
      },
      timeline: [
        { label: "Kickoff", date: "2026-12-01" },
        { label: "First progress update", date: "2026-12-08" },
      ],
    });

    // No field chips remain in the snapshot document
    expect(extractFieldKeys(result.doc)).toEqual([]);

    // Missing field marker inserted and reported
    expect(result.missingFields).toEqual([{ key: "call_time", label: "Strategy Call Time" }]);

    const serialized = JSON.stringify(result.doc);
    expect(serialized).toContain("Acme India");
    expect(serialized).toContain("₹1,23,456");
    expect(serialized).toContain("01 Dec 2026");
    expect(serialized).toContain("[Strategy Call Time]");
    expect(serialized).toContain("Kickoff – 01 Dec 2026");
    expect(serialized).toContain("First progress update – 08 Dec 2026");

    // URL gets clickable link mark
    const bookingParagraph = result.doc.content[3];
    expect(bookingParagraph?.content?.[1]?.marks).toEqual([
      { type: "link", attrs: { href: "https://calendar.app.google/demo" } },
    ]);

    // Multiline long_text includes hardBreak
    const scopeParagraph = result.doc.content[4];
    expect(scopeParagraph?.content?.map((n) => n.type)).toEqual(["text", "hardBreak", "text"]);

    // Standalone {{timeline}} expands to bulletList
    const timelineBlock = result.doc.content[5];
    expect(timelineBlock?.type).toBe("bulletList");
    expect(timelineBlock?.content).toHaveLength(2);
  });

  it("counts and selectively re-fills [Label] missing markers without overwriting edits", () => {
    const initialDoc: TiptapDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Custom intro. Book here: [Booking Link] by [Start Date]." },
          ],
        },
      ],
    };

    const present = findPresentMissingMarkers(initialDoc, testFields);
    expect(present.count).toBe(2);

    const refilled = refillMissingMarkersInDoc(initialDoc, {
      fields: testFields,
      values: {
        booking_link: "https://cal.example.com/meet",
        start_date: "", // still missing
      },
    });

    expect(refilled.replacedCount).toBe(1);
    expect(refilled.remainingMissing).toEqual([{ key: "start_date", label: "Start Date" }]);
    expect(refilled.doc.content[0]?.content?.[0]).toEqual({
      type: "text",
      text: "Custom intro. Book here: ",
    });
    expect(refilled.doc.content[0]?.content?.[1]).toEqual({
      type: "text",
      text: "https://cal.example.com/meet",
      marks: [{ type: "link", attrs: { href: "https://cal.example.com/meet" } }],
    });
    expect(refilled.doc.content[0]?.content?.[2]).toEqual({
      type: "text",
      text: " by [Start Date].",
    });
  });
});
