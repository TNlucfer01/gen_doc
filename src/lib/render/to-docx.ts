import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  type IParagraphOptions,
  type ParagraphChild,
} from "docx";
import { formatIstDateTime } from "@/lib/time";
import { isSafeHref, type TiptapDoc, type TiptapMark, type TiptapNode } from "@/lib/tiptap/schema";
import { formatContactFooterLine, normalizeHexColor, type DocumentExportOptions } from "./types";

const ORDERED_LIST_REF = "ordered-list";

function buildParagraphChildren(nodes: TiptapNode[] | undefined): ParagraphChild[] {
  if (!nodes || nodes.length === 0) {
    return [new TextRun("")];
  }

  const children: ParagraphChild[] = [];

  for (const node of nodes) {
    if (node.type === "hardBreak") {
      children.push(new TextRun({ break: 1 }));
      continue;
    }

    if (node.type === "field") {
      const key = typeof node.attrs?.key === "string" ? node.attrs.key : "";
      children.push(new TextRun(`{{${key}}}`));
      continue;
    }

    if (node.type !== "text") {
      continue;
    }

    const marks: TiptapMark[] = node.marks ?? [];
    const bold = marks.some((m) => m.type === "bold");
    const italics = marks.some((m) => m.type === "italic");
    const underline = marks.some((m) => m.type === "underline") ? {} : undefined;
    const strike = marks.some((m) => m.type === "strike");
    const linkMark = marks.find((m) => m.type === "link");
    const href = typeof linkMark?.attrs?.href === "string" ? linkMark.attrs.href.trim() : "";

    if (href && isSafeHref(href)) {
      children.push(
        new ExternalHyperlink({
          link: href,
          children: [
            new TextRun({
              text: node.text ?? "",
              style: "Hyperlink",
              bold,
              italics,
              underline: {},
              strike,
              color: "2563EB",
            }),
          ],
        }),
      );
    } else {
      children.push(
        new TextRun({
          text: node.text ?? "",
          bold,
          italics,
          underline,
          strike,
        }),
      );
    }
  }

  return children.length > 0 ? children : [new TextRun("")];
}

function mapDocxAlignment(
  attrs: Record<string, unknown> | undefined,
): IParagraphOptions["alignment"] {
  switch (attrs?.textAlign) {
    case "center":
      return AlignmentType.CENTER;
    case "right":
      return AlignmentType.RIGHT;
    case "justify":
      return AlignmentType.BOTH;
    default:
      return undefined;
  }
}

function convertListItems(items: TiptapNode[], mode: "bullet" | "ordered"): Paragraph[] {
  const out: Paragraph[] = [];

  for (const item of items) {
    const blocks = item.content ?? [];
    if (blocks.length === 0) {
      out.push(
        new Paragraph({
          text: "",
          ...(mode === "bullet"
            ? { bullet: { level: 0 } }
            : { numbering: { reference: ORDERED_LIST_REF, level: 0 } }),
        }),
      );
      continue;
    }

    for (let i = 0; i < blocks.length; i++) {
      const child = blocks[i]!;
      if (child.type === "paragraph" || child.type === "heading") {
        out.push(
          new Paragraph({
            children: buildParagraphChildren(child.content),
            spacing: { after: 100 },
            ...(i === 0
              ? mode === "bullet"
                ? { bullet: { level: 0 } }
                : { numbering: { reference: ORDERED_LIST_REF, level: 0 } }
              : { indent: { left: 720 } }),
          }),
        );
      }
    }
  }

  return out;
}

function convertBlockNodes(nodes: TiptapNode[]): (Paragraph | Table)[] {
  const output: (Paragraph | Table)[] = [];

  for (const node of nodes) {
    const alignment = mapDocxAlignment(node.attrs);

    switch (node.type) {
      case "heading": {
        const level = Number(node.attrs?.level ?? 2);
        const heading =
          level === 1
            ? HeadingLevel.HEADING_1
            : level === 3
              ? HeadingLevel.HEADING_3
              : HeadingLevel.HEADING_2;
        output.push(
          new Paragraph({
            heading,
            alignment,
            spacing: { before: level === 1 ? 0 : 200, after: 120 },
            children: buildParagraphChildren(node.content),
          }),
        );
        break;
      }
      case "paragraph": {
        output.push(
          new Paragraph({
            alignment,
            spacing: { after: 140 },
            children: buildParagraphChildren(node.content),
          }),
        );
        break;
      }
      case "bulletList": {
        output.push(...convertListItems(node.content ?? [], "bullet"));
        break;
      }
      case "orderedList": {
        output.push(...convertListItems(node.content ?? [], "ordered"));
        break;
      }
      case "blockquote": {
        for (const inner of node.content ?? []) {
          output.push(
            new Paragraph({
              indent: { left: 480 },
              border: {
                left: { style: BorderStyle.SINGLE, size: 12, color: "D4D4D8" },
              },
              spacing: { after: 120 },
              children: buildParagraphChildren(inner.content),
            }),
          );
        }
        break;
      }
      case "horizontalRule": {
        output.push(
          new Paragraph({
            border: {
              bottom: { style: BorderStyle.SINGLE, size: 6, color: "E4E4E7" },
            },
            spacing: { before: 120, after: 120 },
          }),
        );
        break;
      }
      case "table": {
        const rows = node.content ?? [];
        const colCount = rows.reduce((max, row) => Math.max(max, row.content?.length ?? 0), 0);
        if (rows.length === 0 || colCount === 0) break;

        const widthPct = Math.floor(100 / colCount);
        const tableRows = rows.map((row) => {
          const rawCells = row.content ?? [];
          const cells: TableCell[] = [];
          for (let col = 0; col < colCount; col++) {
            const cell = rawCells[col];
            const isHeader = cell?.type === "tableHeader";
            const cellParagraphs =
              cell && cell.content && cell.content.length > 0
                ? convertBlockNodes(cell.content).filter(
                    (item): item is Paragraph => item instanceof Paragraph,
                  )
                : [new Paragraph("")];

            cells.push(
              new TableCell({
                width: { size: widthPct, type: WidthType.PERCENTAGE },
                shading: isHeader
                  ? { type: ShadingType.CLEAR, fill: "F4F4F5", color: "auto" }
                  : undefined,
                children: cellParagraphs.length > 0 ? cellParagraphs : [new Paragraph("")],
              }),
            );
          }
          return new TableRow({
            tableHeader: rawCells.some((cell) => cell.type === "tableHeader"),
            children: cells,
          });
        });

        output.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: tableRows,
          }),
        );
        output.push(new Paragraph({ spacing: { after: 120 } }));
        break;
      }
      default:
        break;
    }
  }

  return output;
}

function decodeLogoDataUrl(
  logoDataUrl: string | null,
): { type: "png" | "jpg"; data: Buffer } | null {
  if (!logoDataUrl) {
    return null;
  }
  const match = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/i.exec(logoDataUrl.trim());
  if (!match) {
    return null;
  }
  const type = match[1]!.toLowerCase() === "png" ? "png" : "jpg";
  return {
    type,
    data: Buffer.from(match[2]!, "base64"),
  };
}

export function buildDocxDocument(doc: TiptapDoc, options: DocumentExportOptions): Document {
  const brandColorHex = normalizeHexColor(options.brand.brandColor).slice(1).toUpperCase();
  const companyName = options.brand.companyName.trim() || "Your Company";
  const footerContact = formatContactFooterLine(options.brand);
  const logoImage = decodeLogoDataUrl(options.brand.logoDataUrl);

  const bodyChildren = convertBlockNodes(doc.content);

  if (options.acceptance) {
    bodyChildren.push(
      new Paragraph({
        spacing: { before: 280, after: 80 },
        border: {
          top: { style: BorderStyle.SINGLE, size: 6, color: "BAE6FD" },
          bottom: { style: BorderStyle.SINGLE, size: 6, color: "BAE6FD" },
          left: { style: BorderStyle.SINGLE, size: 6, color: "BAE6FD" },
          right: { style: BorderStyle.SINGLE, size: 6, color: "BAE6FD" },
        },
        shading: { type: ShadingType.CLEAR, fill: "F0F9FF", color: "auto" },
        children: [
          new TextRun({ text: "Agreement Accepted\n", bold: true, color: "0C4A6E" }),
          new TextRun({ break: 1, text: `Signed by: ${options.acceptance.typedName}` }),
          new TextRun({
            break: 1,
            text: `Accepted at: ${formatIstDateTime(options.acceptance.acceptedAtIso)}`,
          }),
          new TextRun({
            break: 1,
            text: `Recorded IP: ${options.acceptance.ip ?? "Not recorded"}`,
          }),
        ],
      }),
    );
  }

  const headerParagraph = new Paragraph({
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 12, color: brandColorHex },
    },
    spacing: { after: 180 },
    children: [
      ...(logoImage
        ? [
            new ImageRun({
              type: logoImage.type,
              data: logoImage.data,
              transformation: { width: 110, height: 32 },
            }),
            new TextRun({ text: "    " }),
          ]
        : [
            new TextRun({
              text: companyName,
              bold: true,
              size: 26,
              color: brandColorHex,
            }),
          ]),
      new TextRun({
        text: `   |   ${options.clientName} — ${options.title}`,
        size: 18,
        color: "71717A",
      }),
    ],
  });

  const footerParagraph = new Paragraph({
    border: {
      top: { style: BorderStyle.SINGLE, size: 4, color: "E4E4E7" },
    },
    spacing: { before: 120 },
    children: [
      new TextRun({
        text: footerContact ? `${footerContact}   |   Page ` : "Page ",
        size: 16,
        color: "71717A",
      }),
      new TextRun({ children: [PageNumber.CURRENT], size: 16, color: "71717A" }),
      new TextRun({ text: " of ", size: 16, color: "71717A" }),
      new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: "71717A" }),
    ],
  });

  return new Document({
    title: options.title,
    creator: companyName,
    numbering: {
      config: [
        {
          reference: ORDERED_LIST_REF,
          levels: [
            {
              level: 0,
              format: LevelFormat.DECIMAL,
              text: "%1.",
              alignment: AlignmentType.START,
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 width in twips
              height: 16838, // A4 height in twips
            },
            margin: {
              top: 1440,
              right: 1134,
              bottom: 1440,
              left: 1134,
            },
          },
        },
        headers: {
          default: new Header({ children: [headerParagraph] }),
        },
        footers: {
          default: new Footer({ children: [footerParagraph] }),
        },
        children: bodyChildren.length > 0 ? bodyChildren : [new Paragraph("")],
      },
    ],
  });
}

export async function toDocxBuffer(
  doc: TiptapDoc,
  options: DocumentExportOptions,
): Promise<Buffer> {
  const docxDocument = buildDocxDocument(doc, options);
  return Packer.toBuffer(docxDocument);
}
