import { formatIstDate, formatIstDateTime, parseDateValue } from "@/lib/time";
import {
  isSafeHref,
  sanitizeTiptapDoc,
  type TiptapDoc,
  type TiptapMark,
  type TiptapNode,
} from "@/lib/tiptap/schema";
import type { FieldDefinitionDto } from "@/server/dal/dto";

export type FillFieldDefinition = Pick<FieldDefinitionDto, "key" | "label" | "type">;

export interface TimelineFillItem {
  label: string;
  date: string;
}

export interface MissingFieldEntry {
  key: string;
  label: string;
}

export interface FillTemplateOptions {
  values: Record<string, string | undefined | null>;
  fields: ReadonlyArray<FillFieldDefinition>;
  timeline?: ReadonlyArray<TimelineFillItem>;
}

export interface FillTemplateResult {
  doc: TiptapDoc;
  missingFields: MissingFieldEntry[];
}

const NUMERIC_VALUE_REGEX = /^-?\d+(?:\.\d{1,4})?$/;

export function formatInrNumber(rawValue: string): string | null {
  const cleaned = rawValue.replace(/[₹,\s]/g, "");
  if (!cleaned || !NUMERIC_VALUE_REGEX.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num)) {
    return null;
  }

  const formattedAbs = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: Number.isInteger(num) ? 0 : 2,
  }).format(Math.abs(num));

  return `${num < 0 ? "-" : ""}₹${formattedAbs}`;
}

function formatPlainNumber(rawValue: string): string | null {
  const cleaned = rawValue.replace(/[,\s]/g, "");
  if (!cleaned || !NUMERIC_VALUE_REGEX.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num)) {
    return null;
  }

  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: Number.isInteger(num) ? 0 : 4,
  }).format(num);
}

export function formatFieldValueForDocument(
  key: string,
  rawValue: string | undefined | null,
  field: FillFieldDefinition | undefined,
): { isMissing: boolean; text: string; href?: string } {
  const label = field?.label ?? key;
  const trimmed = typeof rawValue === "string" ? rawValue.trim() : "";

  if (!trimmed) {
    return {
      isMissing: true,
      text: `[${label}]`,
    };
  }

  switch (field?.type) {
    case "currency_inr":
      return {
        isMissing: false,
        text: formatInrNumber(trimmed) ?? trimmed,
      };
    case "date":
      return {
        isMissing: false,
        text: parseDateValue(trimmed) ? formatIstDate(trimmed) : trimmed,
      };
    case "datetime":
      return {
        isMissing: false,
        text: parseDateValue(trimmed) ? formatIstDateTime(trimmed) : trimmed,
      };
    case "number":
      return {
        isMissing: false,
        text: formatPlainNumber(trimmed) ?? trimmed,
      };
    case "url":
      return {
        isMissing: false,
        text: trimmed,
        href: isSafeHref(trimmed) ? trimmed : undefined,
      };
    default:
      return {
        isMissing: false,
        text: trimmed,
      };
  }
}

function textToInlineNodes(
  text: string,
  baseMarks: TiptapMark[] | undefined,
  href?: string,
): TiptapNode[] {
  const marks: TiptapMark[] = baseMarks ? [...baseMarks] : [];
  if (href && !marks.some((mark) => mark.type === "link")) {
    marks.push({ type: "link", attrs: { href } });
  }
  const effectiveMarks = marks.length > 0 ? marks : undefined;

  const lines = text.split(/\r?\n/);
  const nodes: TiptapNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (line.length > 0 || lines.length === 1) {
      nodes.push(
        effectiveMarks
          ? { type: "text", text: line, marks: effectiveMarks }
          : { type: "text", text: line },
      );
    }
    if (i < lines.length - 1) {
      nodes.push({ type: "hardBreak" });
    }
  }
  return nodes;
}

function isStandaloneTimelineParagraph(node: TiptapNode): boolean {
  if (node.type !== "paragraph" || !Array.isArray(node.content) || node.content.length === 0) {
    return false;
  }

  let hasTimelineField = false;
  for (const child of node.content) {
    if (child.type === "field" && child.attrs?.key === "timeline") {
      hasTimelineField = true;
      continue;
    }
    if (child.type === "text" && (!child.text || child.text.trim().length === 0)) {
      continue;
    }
    return false;
  }
  return hasTimelineField;
}

function buildTimelineListNode(timeline: ReadonlyArray<TimelineFillItem>): TiptapNode {
  return {
    type: "bulletList",
    content: timeline.map((item) => ({
      type: "listItem",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: `${item.label} – ${formatIstDate(item.date)}`,
            },
          ],
        },
      ],
    })),
  };
}

function fillNodesList(
  nodes: TiptapNode[],
  fieldsByKey: ReadonlyMap<string, FillFieldDefinition>,
  values: Record<string, string | undefined | null>,
  timeline: ReadonlyArray<TimelineFillItem>,
  missingMap: Map<string, MissingFieldEntry>,
): TiptapNode[] {
  const result: TiptapNode[] = [];

  for (const node of nodes) {
    if (isStandaloneTimelineParagraph(node)) {
      if (timeline.length > 0) {
        result.push(buildTimelineListNode(timeline));
      } else {
        missingMap.set("timeline", { key: "timeline", label: "Timeline" });
        result.push({
          type: "paragraph",
          attrs: node.attrs,
          content: [{ type: "text", text: "[Timeline]" }],
        });
      }
      continue;
    }

    if (node.type === "field") {
      const key = typeof node.attrs?.key === "string" ? node.attrs.key : "";
      if (key === "timeline") {
        if (timeline.length > 0) {
          const formatted = timeline
            .map((item) => `${item.label} – ${formatIstDate(item.date)}`)
            .join("\n");
          result.push(...textToInlineNodes(formatted, node.marks));
        } else {
          missingMap.set("timeline", { key: "timeline", label: "Timeline" });
          result.push({ type: "text", text: "[Timeline]" });
        }
        continue;
      }

      const fieldDef = fieldsByKey.get(key);
      const formatted = formatFieldValueForDocument(key, values[key], fieldDef);
      if (formatted.isMissing) {
        const label = fieldDef?.label ?? key;
        missingMap.set(key, { key, label });
      }
      result.push(...textToInlineNodes(formatted.text, node.marks, formatted.href));
      continue;
    }

    if (node.content) {
      result.push({
        ...node,
        content: fillNodesList(node.content, fieldsByKey, values, timeline, missingMap),
      });
      continue;
    }

    result.push({ ...node });
  }

  return result;
}

/**
 * Generates a concrete Tiptap document snapshot by substituting all `field`
 * nodes with formatted client values, expanding `{{timeline}}`, and inserting
 * `[Label]` markers when values are missing.
 */
export function fillTemplateDoc(
  templateDoc: TiptapDoc,
  options: FillTemplateOptions,
): FillTemplateResult {
  const fieldsByKey = new Map(options.fields.map((field) => [field.key, field]));
  const missingMap = new Map<string, MissingFieldEntry>();
  const timeline = options.timeline ?? [];

  const filledContent = fillNodesList(
    templateDoc.content,
    fieldsByKey,
    options.values,
    timeline,
    missingMap,
  );

  const doc = sanitizeTiptapDoc({
    type: "doc",
    content: filledContent,
  });

  return {
    doc,
    missingFields: Array.from(missingMap.values()),
  };
}

/**
 * Scans a concrete document for known `[Label]` or `[Timeline]` missing markers.
 */
export function findPresentMissingMarkers(
  doc: TiptapDoc,
  fields: ReadonlyArray<Pick<FieldDefinitionDto, "key" | "label">>,
): { markers: MissingFieldEntry[]; count: number } {
  const markerToField = new Map<string, MissingFieldEntry>();
  for (const field of fields) {
    markerToField.set(`[${field.label}]`, { key: field.key, label: field.label });
  }
  markerToField.set("[Timeline]", { key: "timeline", label: "Timeline" });

  const found = new Map<string, MissingFieldEntry>();
  let count = 0;

  function walk(node: TiptapNode) {
    if (node.type === "text" && typeof node.text === "string") {
      for (const [marker, entry] of markerToField.entries()) {
        let index = node.text.indexOf(marker);
        while (index !== -1) {
          count++;
          found.set(entry.key, entry);
          index = node.text.indexOf(marker, index + marker.length);
        }
      }
    }
    if (node.content) {
      for (const child of node.content) {
        walk(child);
      }
    }
  }

  for (const child of doc.content) {
    walk(child);
  }

  return {
    markers: Array.from(found.values()),
    count,
  };
}

/**
 * Replaces `[Label]` markers inside an already-generated document whenever the
 * corresponding client field now has a value (preserving manual edits elsewhere).
 */
export function refillMissingMarkersInDoc(
  doc: TiptapDoc,
  options: Omit<FillTemplateOptions, "timeline">,
): { doc: TiptapDoc; replacedCount: number; remainingMissing: MissingFieldEntry[] } {
  const replacements: Array<{
    marker: string;
    field: FillFieldDefinition;
    formatted: { isMissing: boolean; text: string; href?: string };
  }> = [];

  for (const field of options.fields) {
    const formatted = formatFieldValueForDocument(field.key, options.values[field.key], field);
    if (!formatted.isMissing) {
      replacements.push({
        marker: `[${field.label}]`,
        field,
        formatted,
      });
    }
  }

  let replacedCount = 0;

  function splitTextWithMarker(text: string, marks: TiptapMark[] | undefined): TiptapNode[] {
    if (replacements.length === 0 || !text.includes("[")) {
      return [marks && marks.length > 0 ? { type: "text", text, marks } : { type: "text", text }];
    }

    const out: TiptapNode[] = [];
    let cursor = 0;

    while (cursor < text.length) {
      let earliestIndex = -1;
      let matched: (typeof replacements)[number] | null = null;

      for (const item of replacements) {
        const idx = text.indexOf(item.marker, cursor);
        if (idx !== -1 && (earliestIndex === -1 || idx < earliestIndex)) {
          earliestIndex = idx;
          matched = item;
        }
      }

      if (earliestIndex === -1 || !matched) {
        const tail = text.slice(cursor);
        if (tail.length > 0) {
          out.push(
            marks && marks.length > 0
              ? { type: "text", text: tail, marks }
              : { type: "text", text: tail },
          );
        }
        break;
      }

      if (earliestIndex > cursor) {
        const head = text.slice(cursor, earliestIndex);
        out.push(
          marks && marks.length > 0
            ? { type: "text", text: head, marks }
            : { type: "text", text: head },
        );
      }

      out.push(...textToInlineNodes(matched.formatted.text, marks, matched.formatted.href));
      replacedCount++;
      cursor = earliestIndex + matched.marker.length;
    }

    return out;
  }

  function transformList(nodes: TiptapNode[]): TiptapNode[] {
    const next: TiptapNode[] = [];
    for (const node of nodes) {
      if (node.type === "text" && typeof node.text === "string") {
        next.push(...splitTextWithMarker(node.text, node.marks));
        continue;
      }
      if (node.content) {
        next.push({
          ...node,
          content: transformList(node.content),
        });
        continue;
      }
      next.push({ ...node });
    }
    return next;
  }

  const nextDoc = sanitizeTiptapDoc({
    type: "doc",
    content: transformList(doc.content),
  });
  const remaining = findPresentMissingMarkers(nextDoc, options.fields);

  return {
    doc: nextDoc,
    replacedCount,
    remainingMissing: remaining.markers,
  };
}
