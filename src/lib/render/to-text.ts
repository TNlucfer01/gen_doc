import { isSafeHref, type TiptapDoc, type TiptapNode } from "@/lib/tiptap/schema";

function inlineNodesToText(nodes: TiptapNode[] | undefined): string {
  if (!nodes || nodes.length === 0) {
    return "";
  }

  let out = "";
  for (const node of nodes) {
    if (node.type === "hardBreak") {
      out += "\n";
      continue;
    }

    if (node.type === "field") {
      const key = typeof node.attrs?.key === "string" ? node.attrs.key : "";
      out += `{{${key}}}`;
      continue;
    }

    if (node.type === "text") {
      const text = node.text ?? "";
      const linkMark = node.marks?.find((mark) => mark.type === "link");
      const href = typeof linkMark?.attrs?.href === "string" ? linkMark.attrs.href.trim() : "";

      if (href && isSafeHref(href)) {
        const normalizedHref = href.replace(/^mailto:/i, "");
        if (text.trim() === href || text.trim() === normalizedHref) {
          out += text;
        } else {
          out += `${text} (${href})`;
        }
      } else {
        out += text;
      }
    }
  }
  return out;
}

function listItemToText(item: TiptapNode, prefix: string): string {
  const children = item.content ?? [];
  const lines: string[] = [];

  for (const child of children) {
    if (child.type === "paragraph" || child.type === "heading") {
      lines.push(inlineNodesToText(child.content));
    } else {
      const nested = blockNodeToText(child);
      if (nested) {
        lines.push(nested);
      }
    }
  }

  const joined = lines.filter((line) => line.length > 0).join("\n");
  if (!joined) {
    return prefix;
  }
  const [first, ...rest] = joined.split("\n");
  const indentedRest = rest.map((line) => `  ${line}`);
  return [`${prefix}${first}`, ...indentedRest].join("\n");
}

function blockNodeToText(node: TiptapNode): string {
  switch (node.type) {
    case "heading": {
      const text = inlineNodesToText(node.content).trim();
      return text ? `${text}\n` : "";
    }
    case "paragraph": {
      return inlineNodesToText(node.content);
    }
    case "bulletList": {
      const items = (node.content ?? []).map((item) => listItemToText(item, "- "));
      return items.join("\n");
    }
    case "orderedList": {
      const start = typeof node.attrs?.start === "number" ? node.attrs.start : 1;
      const items = (node.content ?? []).map((item, idx) =>
        listItemToText(item, `${start + idx}. `),
      );
      return items.join("\n");
    }
    case "blockquote": {
      const inner = (node.content ?? []).map(blockNodeToText).filter(Boolean).join("\n");
      return inner
        .split("\n")
        .map((line) => `> ${line}`)
        .join("\n");
    }
    case "horizontalRule":
      return "---";
    case "table": {
      const rows = (node.content ?? []).map((row) => {
        const cells = (row.content ?? []).map((cell) =>
          (cell.content ?? [])
            .map(blockNodeToText)
            .filter(Boolean)
            .join(" ")
            .replace(/\s*\n\s*/g, " "),
        );
        return cells.join(" | ");
      });
      return rows.join("\n");
    }
    default:
      return "";
  }
}

export function tiptapToText(doc: TiptapDoc): string {
  const blocks = doc.content
    .map(blockNodeToText)
    .map((block) => block.replace(/\s+$/g, ""))
    .filter((block, index, all) => !(block === "" && all[index - 1] === ""));

  return blocks
    .join("\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
