import { isSafeHref, type TiptapDoc, type TiptapMark, type TiptapNode } from "@/lib/tiptap/schema";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapMarksHtml(textHtml: string, marks: TiptapMark[] | undefined): string {
  if (!marks || marks.length === 0) {
    return textHtml;
  }

  return marks.reduce((acc, mark) => {
    switch (mark.type) {
      case "bold":
        return `<strong>${acc}</strong>`;
      case "italic":
        return `<em>${acc}</em>`;
      case "underline":
        return `<u>${acc}</u>`;
      case "strike":
        return `<s>${acc}</s>`;
      case "code":
        return `<code style="background:#f4f4f5;padding:1px 4px;border-radius:3px;font-family:monospace">${acc}</code>`;
      case "link": {
        const href = typeof mark.attrs?.href === "string" ? mark.attrs.href.trim() : "";
        if (!href || !isSafeHref(href)) {
          return acc;
        }
        return `<a href="${escapeHtml(href)}" style="color:#2563eb;text-decoration:underline">${acc}</a>`;
      }
      default:
        return acc;
    }
  }, textHtml);
}

function inlineNodesToHtml(nodes: TiptapNode[] | undefined): string {
  if (!nodes || nodes.length === 0) {
    return "";
  }

  return nodes
    .map((node) => {
      if (node.type === "hardBreak") {
        return "<br />";
      }
      if (node.type === "field") {
        const key = typeof node.attrs?.key === "string" ? node.attrs.key : "";
        return escapeHtml(`{{${key}}}`);
      }
      if (node.type === "text") {
        const escaped = escapeHtml(node.text ?? "");
        return wrapMarksHtml(escaped, node.marks);
      }
      return "";
    })
    .join("");
}

function textAlignStyle(attrs: Record<string, unknown> | undefined): string {
  const align = attrs?.textAlign;
  if (align === "center" || align === "right" || align === "justify") {
    return `text-align:${align};`;
  }
  return "";
}

function blockNodeToHtml(node: TiptapNode): string {
  const alignCss = textAlignStyle(node.attrs);

  switch (node.type) {
    case "heading": {
      const level = Number(node.attrs?.level ?? 2);
      const tag = level === 1 ? "h1" : level === 3 ? "h3" : "h2";
      const size = level === 1 ? "20px" : level === 3 ? "15px" : "17px";
      return `<${tag} style="${alignCss}font-size:${size};font-weight:700;margin:14px 0 8px;color:#18181b">${inlineNodesToHtml(node.content)}</${tag}>`;
    }
    case "paragraph": {
      const inner = inlineNodesToHtml(node.content) || "&nbsp;";
      return `<p style="${alignCss}margin:0 0 10px;line-height:1.5;color:#18181b">${inner}</p>`;
    }
    case "bulletList": {
      const items = (node.content ?? []).map(blockNodeToHtml).join("");
      return `<ul style="margin:0 0 10px;padding-left:22px">${items}</ul>`;
    }
    case "orderedList": {
      const items = (node.content ?? []).map(blockNodeToHtml).join("");
      return `<ol style="margin:0 0 10px;padding-left:22px">${items}</ol>`;
    }
    case "listItem": {
      const children = (node.content ?? []).map(blockNodeToHtml).join("");
      return `<li style="margin:0 0 4px">${children}</li>`;
    }
    case "blockquote": {
      const children = (node.content ?? []).map(blockNodeToHtml).join("");
      return `<blockquote style="border-left:3px solid #d4d4d8;padding-left:12px;margin:0 0 12px;color:#52525b">${children}</blockquote>`;
    }
    case "horizontalRule":
      return `<hr style="border:none;border-top:1px solid #e4e4e7;margin:14px 0" />`;
    case "table": {
      const rows = (node.content ?? [])
        .map((row) => {
          const cells = (row.content ?? [])
            .map((cell) => {
              const isHeader = cell.type === "tableHeader";
              const tag = isHeader ? "th" : "td";
              const bg = isHeader ? "background:#f4f4f5;font-weight:600;" : "";
              const body = (cell.content ?? []).map(blockNodeToHtml).join("");
              return `<${tag} style="border:1px solid #d4d4d8;padding:6px 8px;text-align:left;${bg}">${body}</${tag}>`;
            })
            .join("");
          return `<tr>${cells}</tr>`;
        })
        .join("");
      return `<table style="border-collapse:collapse;width:100%;margin:0 0 12px"><tbody>${rows}</tbody></table>`;
    }
    default:
      return "";
  }
}

export function tiptapToHtml(doc: TiptapDoc): string {
  const inner = doc.content.map(blockNodeToHtml).join("");
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#18181b">${inner}</div>`;
}
