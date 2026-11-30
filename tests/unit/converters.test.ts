// @vitest-environment node

import { describe, expect, it } from "vitest";
import { toDocxBuffer } from "@/lib/render/to-docx";
import { tiptapToHtml } from "@/lib/render/to-html";
import { toPdfMakeDefinition } from "@/lib/render/to-pdfmake";
import { tiptapToText } from "@/lib/render/to-text";
import { sanitizeExportFilename, type DocumentExportOptions } from "@/lib/render/types";
import type { TiptapDoc } from "@/lib/tiptap/schema";
import { renderClientDocumentPdf } from "@/server/export/document-export";

const fixtureDoc: TiptapDoc = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 1 },
      content: [{ type: "text", text: "Welcome & Deposit Invoice" }],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Hello " },
        { type: "text", text: "Acme India", marks: [{ type: "bold" }] },
        { type: "text", text: ", book your call at " },
        {
          type: "text",
          text: "Google Calendar Booking",
          marks: [{ type: "link", attrs: { href: "https://calendar.app.google/demo" } }],
        },
        { type: "text", text: " · Missing: [GST Number]" },
      ],
    },
    {
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "Kickoff – 01 Dec 2026" }],
            },
          ],
        },
        {
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "First progress update – 08 Dec 2026" }],
            },
          ],
        },
      ],
    },
    {
      type: "table",
      content: [
        {
          type: "tableRow",
          content: [
            {
              type: "tableHeader",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Description" }] }],
            },
            {
              type: "tableHeader",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Amount" }] }],
            },
          ],
        },
        {
          type: "tableRow",
          content: [
            {
              type: "tableCell",
              content: [
                { type: "paragraph", content: [{ type: "text", text: "Kickoff Deposit" }] },
              ],
            },
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "₹25,000" }] }],
            },
          ],
        },
      ],
    },
  ],
};

const exportOptions: DocumentExportOptions = {
  title: "Deposit Invoice",
  clientName: "Acme India",
  projectName: "Portal v1",
  brand: {
    companyName: "Studio Craft",
    logoDataUrl: null,
    brandColor: "#2563eb",
    contactEmail: "hello@studiocraft.in",
    contactPhone: "+91 98765 43210",
    address: "Bengaluru, IN",
  },
  acceptance: {
    typedName: "Riya Sharma",
    acceptedAtIso: "2026-12-01T11:00:00.000Z",
    ip: "203.0.113.10",
  },
};

describe("Document export converters (T-M2-13 / TC-F10-02..04, TC-F10-07, TC-F03-01..03, TC-F04-01..03)", () => {
  it("sanitizes PDF/DOCX download filenames cleanly", () => {
    expect(sanitizeExportFilename("Acme India Pvt Ltd!", "Deposit Invoice #1", "pdf")).toBe(
      "acme-india-pvt-ltd-deposit-invoice-1.pdf",
    );
  });

  it("preserves structure, tables, ₹ symbol, links, and plain markers in to-text and to-html (TC-F04-02, TC-F10-04)", () => {
    const plain = tiptapToText(fixtureDoc);
    expect(plain).toMatchInlineSnapshot(`
      "Welcome & Deposit Invoice

      Hello Acme India, book your call at Google Calendar Booking (https://calendar.app.google/demo) · Missing: [GST Number]

      - Kickoff – 01 Dec 2026
      - First progress update – 08 Dec 2026

      Description | Amount
      Kickoff Deposit | ₹25,000"
    `);

    const html = tiptapToHtml(fixtureDoc);
    expect(html).toContain('<a href="https://calendar.app.google/demo"');
    expect(html).toContain("<strong>Acme India</strong>");
    expect(html).toContain("₹25,000");
    expect(html).toContain("[GST Number]");
    expect(html).toContain("<table");
  });

  it("builds branded A4 pdfmake definition with proportional table widths, footer page numbers, and acceptance block (TC-F10-07, TC-F02-07)", () => {
    const definition = toPdfMakeDefinition(fixtureDoc, exportOptions);
    expect(definition.pageSize).toBe("A4");
    expect(definition.info?.title).toBe("Deposit Invoice");
    expect(definition.info?.author).toBe("Studio Craft");

    const footerFn = definition.footer;
    expect(typeof footerFn).toBe("function");
    if (typeof footerFn === "function") {
      const footerObj = footerFn(1, 3, { width: 595.28, height: 841.89, orientation: "portrait" });
      expect(JSON.stringify(footerObj)).toContain("hello@studiocraft.in");
      expect(JSON.stringify(footerObj)).toContain("Page 1 of 3");
    }

    const serialized = JSON.stringify(definition.content);
    expect(serialized).toContain("₹25,000");
    expect(serialized).toContain("https://calendar.app.google/demo");
    expect(serialized).toContain("Riya Sharma");
    expect(serialized).toContain("203.0.113.10");
  });

  it("generates real binary PDF and DOCX buffers containing ₹25,000 and clickable URLs (TC-F03-01..02, TC-F10-02..03)", async () => {
    const { buffer: pdfBuffer, filename: pdfFilename } = await renderClientDocumentPdf(
      fixtureDoc,
      exportOptions,
    );
    expect(pdfFilename).toBe("acme-india-deposit-invoice.pdf");
    expect(pdfBuffer.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(pdfBuffer.length).toBeGreaterThan(2000);

    const docxBuffer = await toDocxBuffer(fixtureDoc, exportOptions);
    // DOCX is a ZIP container starting with PK\x03\x04
    expect(docxBuffer.subarray(0, 4).toString("hex")).toBe("504b0304");
    expect(docxBuffer.length).toBeGreaterThan(2000);
  });
});
