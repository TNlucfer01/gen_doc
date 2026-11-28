import { FIELD_KEY_REGEX } from "@/lib/fields";

export interface TiptapMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface TiptapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  marks?: TiptapMark[];
  text?: string;
}

export interface TiptapDoc {
  type: "doc";
  content: TiptapNode[];
}

export const ALLOWED_NODE_TYPES = new Set<string>([
  "doc",
  "paragraph",
  "text",
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "horizontalRule",
  "hardBreak",
  "table",
  "tableRow",
  "tableHeader",
  "tableCell",
  "field",
]);

export const ALLOWED_MARK_TYPES = new Set<string>([
  "bold",
  "italic",
  "underline",
  "strike",
  "code",
  "link",
]);

const ALLOWED_TEXT_ALIGNS = new Set<string>(["left", "center", "right", "justify"]);

export function createEmptyDoc(): TiptapDoc {
  return {
    type: "doc",
    content: [{ type: "paragraph" }],
  };
}

export function isSafeHref(rawHref: unknown): boolean {
  if (typeof rawHref !== "string") {
    return false;
  }
  const trimmed = rawHref.trim();
  if (!trimmed) {
    return false;
  }
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}

function sanitizeMarks(marks: unknown): TiptapMark[] | undefined {
  if (!Array.isArray(marks)) {
    return undefined;
  }
  const result: TiptapMark[] = [];
  for (const item of marks) {
    if (!item || typeof item !== "object") {
      continue;
    }
    const candidate = item as Record<string, unknown>;
    if (typeof candidate.type !== "string" || !ALLOWED_MARK_TYPES.has(candidate.type)) {
      continue;
    }
    if (candidate.type === "link") {
      const attrs =
        candidate.attrs && typeof candidate.attrs === "object"
          ? (candidate.attrs as Record<string, unknown>)
          : null;
      if (!attrs || !isSafeHref(attrs.href)) {
        continue;
      }
      result.push({
        type: "link",
        attrs: { href: String(attrs.href).trim() },
      });
    } else {
      result.push({ type: candidate.type });
    }
  }
  return result.length > 0 ? result : undefined;
}

function sanitizeAttrs(type: string, attrs: unknown): Record<string, unknown> | undefined {
  if (!attrs || typeof attrs !== "object") {
    return undefined;
  }
  const raw = attrs as Record<string, unknown>;
  if (type === "heading") {
    const level = raw.level === 1 || raw.level === 2 || raw.level === 3 ? raw.level : 2;
    const align =
      typeof raw.textAlign === "string" && ALLOWED_TEXT_ALIGNS.has(raw.textAlign)
        ? raw.textAlign
        : undefined;
    return align ? { level, textAlign: align } : { level };
  }
  if (type === "paragraph") {
    if (typeof raw.textAlign === "string" && ALLOWED_TEXT_ALIGNS.has(raw.textAlign)) {
      return { textAlign: raw.textAlign };
    }
    return undefined;
  }
  if (type === "orderedList") {
    if (typeof raw.start === "number" && Number.isInteger(raw.start) && raw.start >= 1) {
      return { start: raw.start };
    }
    return undefined;
  }
  if (type === "tableCell" || type === "tableHeader") {
    const out: Record<string, unknown> = {};
    if (typeof raw.colspan === "number" && Number.isInteger(raw.colspan) && raw.colspan >= 1) {
      out.colspan = raw.colspan;
    }
    if (typeof raw.rowspan === "number" && Number.isInteger(raw.rowspan) && raw.rowspan >= 1) {
      out.rowspan = raw.rowspan;
    }
    return Object.keys(out).length > 0 ? out : undefined;
  }
  if (type === "field") {
    if (typeof raw.key === "string" && FIELD_KEY_REGEX.test(raw.key)) {
      return { key: raw.key };
    }
    return undefined;
  }
  return undefined;
}

function sanitizeNode(node: unknown): TiptapNode[] {
  if (!node || typeof node !== "object") {
    return [];
  }
  const raw = node as Record<string, unknown>;
  const type = raw.type;
  if (typeof type !== "string") {
    return [];
  }

  if (!ALLOWED_NODE_TYPES.has(type)) {
    // Unwrap children from disallowed wrapper containers (unless executable/media blocks)
    if (type === "script" || type === "style" || type === "iframe" || type === "image") {
      return [];
    }
    if (Array.isArray(raw.content)) {
      return raw.content.flatMap(sanitizeNode);
    }
    return [];
  }

  if (type === "text") {
    if (typeof raw.text !== "string") {
      return [];
    }
    const marks = sanitizeMarks(raw.marks);
    return [marks ? { type: "text", text: raw.text, marks } : { type: "text", text: raw.text }];
  }

  if (type === "field") {
    const attrs = sanitizeAttrs("field", raw.attrs);
    if (!attrs) {
      return [];
    }
    return [{ type: "field", attrs }];
  }

  const sanitized: TiptapNode = { type };
  const attrs = sanitizeAttrs(type, raw.attrs);
  if (attrs) {
    sanitized.attrs = attrs;
  }
  if (Array.isArray(raw.content)) {
    const children = raw.content.flatMap(sanitizeNode);
    if (children.length > 0) {
      sanitized.content = children;
    }
  }
  return [sanitized];
}

export function sanitizeTiptapDoc(input: unknown): TiptapDoc {
  if (!input || typeof input !== "object") {
    return createEmptyDoc();
  }
  const raw = input as Record<string, unknown>;
  if (raw.type !== "doc" || !Array.isArray(raw.content)) {
    return createEmptyDoc();
  }
  const content = raw.content.flatMap(sanitizeNode);
  return {
    type: "doc",
    content: content.length > 0 ? content : [{ type: "paragraph" }],
  };
}

function validateNodeRecursive(node: unknown, path: string): string | null {
  if (!node || typeof node !== "object") {
    return `Invalid node at ${path}.`;
  }
  const raw = node as Record<string, unknown>;
  if (typeof raw.type !== "string" || !ALLOWED_NODE_TYPES.has(raw.type)) {
    return `Disallowed node type "${String(raw.type)}" at ${path}.`;
  }

  if (raw.type === "text") {
    if (typeof raw.text !== "string") {
      return `Invalid text node at ${path}.`;
    }
  }

  if (raw.type === "heading") {
    const attrs =
      raw.attrs && typeof raw.attrs === "object"
        ? (raw.attrs as Record<string, unknown>)
        : undefined;
    if (attrs && attrs.level !== 1 && attrs.level !== 2 && attrs.level !== 3) {
      return `Invalid heading level at ${path}.`;
    }
  }

  if (raw.type === "field") {
    const attrs =
      raw.attrs && typeof raw.attrs === "object"
        ? (raw.attrs as Record<string, unknown>)
        : undefined;
    if (!attrs || typeof attrs.key !== "string" || !FIELD_KEY_REGEX.test(attrs.key)) {
      return `Invalid field placeholder key at ${path}.`;
    }
  }

  if (raw.marks !== undefined) {
    if (!Array.isArray(raw.marks)) {
      return `Invalid marks array at ${path}.`;
    }
    for (const mark of raw.marks) {
      if (!mark || typeof mark !== "object") {
        return `Invalid mark at ${path}.`;
      }
      const m = mark as Record<string, unknown>;
      if (typeof m.type !== "string" || !ALLOWED_MARK_TYPES.has(m.type)) {
        return `Disallowed mark "${String(m.type)}" at ${path}.`;
      }
      if (m.type === "link") {
        const attrs =
          m.attrs && typeof m.attrs === "object" ? (m.attrs as Record<string, unknown>) : undefined;
        if (!attrs || !isSafeHref(attrs.href)) {
          return `Unsafe or missing link href at ${path}.`;
        }
      }
    }
  }

  if (raw.content !== undefined) {
    if (!Array.isArray(raw.content)) {
      return `Invalid content array at ${path}.`;
    }
    for (let i = 0; i < raw.content.length; i++) {
      const err = validateNodeRecursive(raw.content[i], `${path}.content[${i}]`);
      if (err) {
        return err;
      }
    }
  }

  return null;
}

export function validateTiptapDoc(
  input: unknown,
): { ok: true; doc: TiptapDoc } | { ok: false; message: string } {
  if (!input || typeof input !== "object") {
    return { ok: false, message: "Document content must be a JSON object." };
  }
  const raw = input as Record<string, unknown>;
  if (raw.type !== "doc" || !Array.isArray(raw.content)) {
    return { ok: false, message: "Document root must be type 'doc' with a content array." };
  }

  for (let i = 0; i < raw.content.length; i++) {
    const err = validateNodeRecursive(raw.content[i], `doc.content[${i}]`);
    if (err) {
      return { ok: false, message: err };
    }
  }

  return { ok: true, doc: input as TiptapDoc };
}

export function extractFieldKeys(doc: TiptapDoc): string[] {
  const keys = new Set<string>();

  function walk(node: TiptapNode) {
    if (node.type === "field" && typeof node.attrs?.key === "string") {
      keys.add(node.attrs.key);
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
  return Array.from(keys);
}

/**
 * Strips Google Docs / Microsoft Word junk markup (`<style>`, `<script>`,
 * inline styles, classes, spans, comments, images) while preserving semantic HTML.
 */
export function sanitizePastedHtml(rawHtml: string): string {
  return rawHtml
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(
      /<(script|style|noscript|iframe|object|embed|svg|meta|link)\b[^>]*>[\s\S]*?<\/\1>/gi,
      "",
    )
    .replace(/<(script|style|noscript|iframe|object|embed|svg|meta|link|img)\b[^>]*\/?>/gi, "")
    .replace(/<\/?(font|o:p|xml)\b[^>]*>/gi, "")
    .replace(/<span\b(?![^>]*data-field-key)[^>]*>/gi, "")
    .replace(/<\/span>/gi, (match, offset, full) => {
      // Preserve closing tag only if an allowed field-key span precedes it without matching close
      const before = full.slice(0, offset);
      const openFields = (before.match(/<span\b[^>]*data-field-key/gi) ?? []).length;
      const closeCount = (before.match(/<\/span>/gi) ?? []).length;
      return openFields > closeCount ? match : "";
    })
    .replace(/\s+(?:style|class|id|dir|lang|aria-[a-z-]+|on[a-z]+)="[^"]*"/gi, "")
    .replace(/\s+(?:style|class|id|dir|lang|aria-[a-z-]+|on[a-z]+)='[^']*'/gi, "")
    .replace(/href\s*=\s*["']\s*(?:javascript|vbscript|data):[^"']*["']/gi, 'href="#"');
}
