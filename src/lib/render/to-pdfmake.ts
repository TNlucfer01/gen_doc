import type { Content, TDocumentDefinitions, TableCell } from "pdfmake/interfaces";
import { formatIstDateTime } from "@/lib/time";
import { isSafeHref, type TiptapDoc, type TiptapMark, type TiptapNode } from "@/lib/tiptap/schema";
import { formatContactFooterLine, normalizeHexColor, type DocumentExportOptions } from "./types";

type PdfTextFragment = {
  text: string;
  bold?: boolean;
  italics?: boolean;
  decoration?: "underline" | "lineThrough" | ("underline" | "lineThrough")[];
  link?: string;
  color?: string;
  background?: string;
};

function buildInlineRuns(nodes: TiptapNode[] | undefined): PdfTextFragment[] {
  if (!nodes || nodes.length === 0) {
    return [{ text: "" }];
  }

  const runs: PdfTextFragment[] = [];

  for (const node of nodes) {
    if (node.type === "hardBreak") {
      runs.push({ text: "\n" });
      continue;
    }

    if (node.type === "field") {
      const key = typeof node.attrs?.key === "string" ? node.attrs.key : "";
      runs.push({ text: `{{${key}}}` });
      continue;
    }

    if (node.type !== "text") {
      continue;
    }

    const run: PdfTextFragment = { text: node.text ?? "" };
    const marks: TiptapMark[] = node.marks ?? [];
    const decorations: ("underline" | "lineThrough")[] = [];

    for (const mark of marks) {
      if (mark.type === "bold") run.bold = true;
      if (mark.type === "italic") run.italics = true;
      if (mark.type === "underline") decorations.push("underline");
      if (mark.type === "strike") decorations.push("lineThrough");
      if (mark.type === "code") run.background = "#f4f4f5";
      if (mark.type === "link") {
        const href = typeof mark.attrs?.href === "string" ? mark.attrs.href.trim() : "";
        if (href && isSafeHref(href)) {
          run.link = href;
          run.color = "#2563eb";
          decorations.push("underline");
        }
      }
    }

    if (decorations.length === 1) {
      run.decoration = decorations[0];
    } else if (decorations.length > 1) {
      run.decoration = Array.from(new Set(decorations));
    }

    runs.push(run);
  }

  return runs.length > 0 ? runs : [{ text: "" }];
}

function mapAlignment(
  attrs: Record<string, unknown> | undefined,
): "left" | "center" | "right" | "justify" | undefined {
  const align = attrs?.textAlign;
  if (align === "left" || align === "center" || align === "right" || align === "justify") {
    return align;
  }
  return undefined;
}

function convertListItem(item: TiptapNode): Content {
  const children = (item.content ?? []).map(convertBlockNode);
  if (children.length === 0) {
    return "";
  }
  if (children.length === 1) {
    return children[0]!;
  }
  return { stack: children };
}

function convertTableNode(node: TiptapNode): Content {
  const rows = node.content ?? [];
  const columnCount = rows.reduce((max, row) => Math.max(max, row.content?.length ?? 0), 0);
  if (rows.length === 0 || columnCount === 0) {
    return { text: "" };
  }

  let hasHeaderRow = false;
  const body: TableCell[][] = rows.map((row, rowIndex) => {
    const rawCells = row.content ?? [];
    const mappedCells: TableCell[] = [];

    for (let col = 0; col < columnCount; col++) {
      const cell = rawCells[col];
      if (!cell) {
        mappedCells.push({ text: "" });
        continue;
      }

      const isHeader = cell.type === "tableHeader";
      if (rowIndex === 0 && isHeader) {
        hasHeaderRow = true;
      }

      const cellBlocks = (cell.content ?? []).map(convertBlockNode);
      const cellContent: Content = cellBlocks.length === 1 ? cellBlocks[0]! : { stack: cellBlocks };

      mappedCells.push({
        stack: [cellContent],
        fillColor: isHeader ? "#f4f4f5" : undefined,
        bold: isHeader ? true : undefined,
        margin: [4, 4, 4, 4],
      });
    }

    return mappedCells;
  });

  return {
    margin: [0, 6, 0, 10],
    table: {
      headerRows: hasHeaderRow ? 1 : 0,
      widths: Array<string>(columnCount).fill("*"),
      body,
    },
    layout: {
      hLineColor: () => "#d4d4d8",
      vLineColor: () => "#d4d4d8",
      hLineWidth: () => 0.75,
      vLineWidth: () => 0.75,
    },
  };
}

function convertBlockNode(node: TiptapNode): Content {
  const alignment = mapAlignment(node.attrs);

  switch (node.type) {
    case "heading": {
      const level = Number(node.attrs?.level ?? 2);
      const fontSize = level === 1 ? 18 : level === 3 ? 12.5 : 14.5;
      const topMargin = level === 1 ? 0 : level === 3 ? 8 : 12;
      return {
        text: buildInlineRuns(node.content),
        fontSize,
        bold: true,
        alignment,
        color: "#18181b",
        margin: [0, topMargin, 0, 6],
      };
    }
    case "paragraph": {
      return {
        text: buildInlineRuns(node.content),
        alignment,
        margin: [0, 0, 0, 7],
      };
    }
    case "bulletList": {
      return {
        ul: (node.content ?? []).map(convertListItem),
        margin: [0, 0, 0, 8],
      };
    }
    case "orderedList": {
      const start = typeof node.attrs?.start === "number" ? node.attrs.start : undefined;
      return {
        ol: (node.content ?? []).map(convertListItem),
        start,
        margin: [0, 0, 0, 8],
      };
    }
    case "blockquote": {
      return {
        margin: [0, 4, 0, 8],
        table: {
          widths: ["*"],
          body: [
            [
              {
                stack: (node.content ?? []).map(convertBlockNode),
                margin: [8, 2, 4, 2],
                color: "#52525b",
              },
            ],
          ],
        },
        layout: {
          hLineWidth: () => 0,
          vLineWidth: (i) => (i === 0 ? 2 : 0),
          vLineColor: () => "#d4d4d8",
        },
      };
    }
    case "horizontalRule": {
      return {
        margin: [0, 8, 0, 8],
        canvas: [
          {
            type: "line",
            x1: 0,
            y1: 0,
            x2: 511,
            y2: 0,
            lineWidth: 0.75,
            lineColor: "#e4e4e7",
          },
        ],
      };
    }
    case "table":
      return convertTableNode(node);
    default:
      return { text: "" };
  }
}

export function toPdfMakeDefinition(
  doc: TiptapDoc,
  options: DocumentExportOptions,
): TDocumentDefinitions {
  const brandColor = normalizeHexColor(options.brand.brandColor);
  const companyName = options.brand.companyName.trim() || "Your Company";
  const footerContact = formatContactFooterLine(options.brand);
  const hasLogo = Boolean(
    options.brand.logoDataUrl &&
    /^data:image\/(?:png|jpeg);base64,/i.test(options.brand.logoDataUrl),
  );

  const content: Content[] = doc.content.map(convertBlockNode);

  if (options.acceptance) {
    content.push({
      margin: [0, 16, 0, 0],
      table: {
        widths: ["*"],
        body: [
          [
            {
              fillColor: "#f0f9ff",
              margin: [10, 8, 10, 8],
              stack: [
                {
                  text: "Agreement Accepted",
                  bold: true,
                  fontSize: 11,
                  color: "#0c4a6e",
                  margin: [0, 0, 0, 4],
                },
                {
                  text: `Signed by: ${options.acceptance.typedName}`,
                  fontSize: 9.5,
                },
                {
                  text: `Accepted at: ${formatIstDateTime(options.acceptance.acceptedAtIso)}`,
                  fontSize: 9.5,
                },
                {
                  text: `Recorded IP: ${options.acceptance.ip ?? "Not recorded"}`,
                  fontSize: 9.5,
                },
              ],
            },
          ],
        ],
      },
      layout: {
        hLineColor: () => "#bae6fd",
        vLineColor: () => "#bae6fd",
        hLineWidth: () => 0.75,
        vLineWidth: () => 0.75,
      },
    });
  }

  return {
    pageSize: "A4",
    pageMargins: [42, 82, 42, 54],
    info: {
      title: options.title,
      author: companyName,
      subject: options.clientName,
    },
    defaultStyle: {
      font: "Roboto",
      fontSize: 10.5,
      lineHeight: 1.35,
      color: "#18181b",
    },
    header: {
      margin: [42, 22, 42, 0],
      stack: [
        {
          columns: [
            hasLogo && options.brand.logoDataUrl
              ? {
                  width: "auto" as const,
                  stack: [
                    {
                      image: options.brand.logoDataUrl,
                      fit: [120, 28],
                    },
                  ],
                }
              : {
                  text: companyName,
                  bold: true,
                  fontSize: 14,
                  color: brandColor,
                  width: "auto" as const,
                },
            {
              width: "*" as const,
              alignment: "right" as const,
              stack: [
                { text: options.clientName, bold: true, fontSize: 9.5, color: "#18181b" },
                { text: options.title, fontSize: 8.5, color: "#71717a" },
              ],
            },
          ],
        },
        {
          margin: [0, 8, 0, 0],
          canvas: [
            {
              type: "line",
              x1: 0,
              y1: 0,
              x2: 511,
              y2: 0,
              lineWidth: 1.5,
              lineColor: brandColor,
            },
          ],
        },
      ],
    },
    footer: (currentPage, pageCount) => ({
      margin: [42, 12, 42, 0],
      stack: [
        {
          canvas: [
            {
              type: "line",
              x1: 0,
              y1: 0,
              x2: 511,
              y2: 0,
              lineWidth: 0.5,
              lineColor: "#e4e4e7",
            },
          ],
        },
        {
          margin: [0, 6, 0, 0],
          columns: [
            {
              width: "*",
              text: footerContact,
              fontSize: 8,
              color: "#71717a",
            },
            {
              width: "auto",
              alignment: "right",
              text: `Page ${currentPage} of ${pageCount}`,
              fontSize: 8,
              color: "#71717a",
            },
          ],
        },
      ],
    }),
    content,
  };
}
