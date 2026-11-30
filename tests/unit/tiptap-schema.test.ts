import { describe, expect, it } from "vitest";
import {
  extractFieldKeys,
  isSafeHref,
  sanitizePastedHtml,
  sanitizeTiptapDoc,
  validateTiptapDoc,
} from "@/lib/tiptap/schema";

describe("Tiptap shared schema & validator (T-M2-06)", () => {
  it("accepts valid Tiptap document with headings, tables, links, and field chips (TC-F09-01)", () => {
    const doc = {
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 1 },
          content: [{ type: "text", text: "Agreement" }],
        },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Deposit: " },
            { type: "field", attrs: { key: "deposit_amount" } },
            {
              type: "text",
              text: " Pay details",
              marks: [{ type: "link", attrs: { href: "https://example.com" } }],
            },
          ],
        },
      ],
    };

    const result = validateTiptapDoc(doc);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(extractFieldKeys(result.doc)).toEqual(["deposit_amount"]);
    }
  });

  it("rejects injected script/image nodes and javascript: links on server validation", () => {
    const withScript = validateTiptapDoc({
      type: "doc",
      content: [{ type: "script", content: [{ type: "text", text: "alert(1)" }] }],
    });
    expect(withScript.ok).toBe(false);

    const withUnsafeLink = validateTiptapDoc({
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
    });
    expect(withUnsafeLink.ok).toBe(false);
    expect(isSafeHref("javascript:alert(1)")).toBe(false);
    expect(isSafeHref("https://cal.example.com")).toBe(true);
  });

  it("sanitizes messy Google Docs / Word HTML while keeping headings and lists (TC-F09-04)", () => {
    const messyHtml = `
      <style>.docs-internal{color:red}</style>
      <script>alert('xss')</script>
      <h2 class="c1" style="font-family:Arial;color:#333"><span style="font-weight:700">Scope</span></h2>
      <ul class="lst" style="margin:0"><li style="line-height:1.5"><span style="color:#000">Item 1</span></li></ul>
      <p><a href="javascript:alert(1)">Bad</a></p>
    `;

    const clean = sanitizePastedHtml(messyHtml);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("<style");
    expect(clean).not.toContain("style=");
    expect(clean).not.toContain("class=");
    expect(clean).not.toContain("javascript:");
    expect(clean).toContain("<h2>Scope</h2>");
    expect(clean).toContain("<ul><li>Item 1</li></ul>");
  });

  it("strips disallowed nodes from JSON via sanitizeTiptapDoc", () => {
    const sanitized = sanitizeTiptapDoc({
      type: "doc",
      content: [
        { type: "image", attrs: { src: "x.png" } },
        {
          type: "paragraph",
          attrs: { textAlign: "center", evil: "dropme" },
          content: [{ type: "text", text: "Safe" }],
        },
      ],
    });

    expect(sanitized.content).toEqual([
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{ type: "text", text: "Safe" }],
      },
    ]);
  });
});
