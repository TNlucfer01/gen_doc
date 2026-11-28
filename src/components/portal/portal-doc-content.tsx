import type { ReactNode } from "react";
import { isSafeHref, type TiptapDoc, type TiptapMark, type TiptapNode } from "@/lib/tiptap/schema";

function applyMarks(
  children: ReactNode,
  marks: TiptapMark[] | undefined,
  keyPrefix: string,
): ReactNode {
  if (!marks || marks.length === 0) {
    return children;
  }

  return marks.reduce<ReactNode>((acc, mark, index) => {
    const markKey = `${keyPrefix}-m-${index}`;
    switch (mark.type) {
      case "bold":
        return <strong key={markKey}>{acc}</strong>;
      case "italic":
        return <em key={markKey}>{acc}</em>;
      case "underline":
        return <u key={markKey}>{acc}</u>;
      case "strike":
        return <s key={markKey}>{acc}</s>;
      case "code":
        return (
          <code key={markKey} className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-xs">
            {acc}
          </code>
        );
      case "link": {
        const href = typeof mark.attrs?.href === "string" ? mark.attrs.href : "#";
        return isSafeHref(href) ? (
          <a
            key={markKey}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-blue-600 underline"
          >
            {acc}
          </a>
        ) : (
          acc
        );
      }
      default:
        return acc;
    }
  }, children);
}

function renderInline(nodes: TiptapNode[] | undefined, keyPrefix: string): ReactNode {
  if (!nodes || nodes.length === 0) {
    return null;
  }

  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    if (node.type === "text") {
      return <span key={key}>{applyMarks(node.text ?? "", node.marks, key)}</span>;
    }
    if (node.type === "hardBreak") {
      return <br key={key} />;
    }
    if (node.type === "field") {
      return <span key={key}>{`[${String(node.attrs?.key ?? "")}]`}</span>;
    }
    return null;
  });
}

function renderBlock(node: TiptapNode, keyPrefix: string): ReactNode {
  const align =
    typeof node.attrs?.textAlign === "string"
      ? (node.attrs.textAlign as "left" | "center" | "right" | "justify")
      : undefined;
  const style = align ? { textAlign: align } : undefined;

  switch (node.type) {
    case "heading": {
      const level = Number(node.attrs?.level ?? 2);
      const inline = renderInline(node.content, keyPrefix);
      if (level === 1) {
        return (
          <h1
            key={keyPrefix}
            style={style}
            className="mb-3 text-xl font-bold text-zinc-900 sm:text-2xl"
          >
            {inline}
          </h1>
        );
      }
      if (level === 3) {
        return (
          <h3
            key={keyPrefix}
            style={style}
            className="mt-4 mb-1.5 text-base font-semibold text-zinc-900"
          >
            {inline}
          </h3>
        );
      }
      return (
        <h2
          key={keyPrefix}
          style={style}
          className="mt-5 mb-2 text-lg font-semibold text-zinc-900 sm:text-xl"
        >
          {inline}
        </h2>
      );
    }
    case "paragraph":
      return (
        <p key={keyPrefix} style={style} className="my-2 break-words leading-relaxed text-zinc-800">
          {renderInline(node.content, keyPrefix) ?? "\u00a0"}
        </p>
      );
    case "bulletList":
      return (
        <ul key={keyPrefix} className="my-2 list-disc space-y-1 pl-5 text-zinc-800">
          {node.content?.map((child, idx) => renderBlock(child, `${keyPrefix}-li-${idx}`))}
        </ul>
      );
    case "orderedList":
      return (
        <ol key={keyPrefix} className="my-2 list-decimal space-y-1 pl-5 text-zinc-800">
          {node.content?.map((child, idx) => renderBlock(child, `${keyPrefix}-li-${idx}`))}
        </ol>
      );
    case "listItem":
      return (
        <li key={keyPrefix}>
          {node.content?.map((child, idx) => renderBlock(child, `${keyPrefix}-c-${idx}`))}
        </li>
      );
    case "blockquote":
      return (
        <blockquote
          key={keyPrefix}
          className="my-3 border-l-4 border-zinc-300 pl-3 italic text-zinc-700"
        >
          {node.content?.map((child, idx) => renderBlock(child, `${keyPrefix}-bq-${idx}`))}
        </blockquote>
      );
    case "horizontalRule":
      return <hr key={keyPrefix} className="my-4 border-zinc-200" />;
    case "table":
      return (
        <div key={keyPrefix} className="my-4 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <tbody>
              {node.content?.map((row, rIdx) => (
                <tr key={`${keyPrefix}-r-${rIdx}`}>
                  {row.content?.map((cell, cIdx) => {
                    const Tag = cell.type === "tableHeader" ? "th" : "td";
                    return (
                      <Tag
                        key={`${keyPrefix}-c-${rIdx}-${cIdx}`}
                        className={
                          cell.type === "tableHeader"
                            ? "border border-zinc-300 bg-zinc-50 p-2 text-left font-semibold text-zinc-900"
                            : "border border-zinc-300 p-2 align-top text-zinc-800"
                        }
                      >
                        {cell.content?.map((child, idx) =>
                          renderBlock(child, `${keyPrefix}-cell-${rIdx}-${cIdx}-${idx}`),
                        )}
                      </Tag>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    default:
      return null;
  }
}

export function PortalDocContent({ doc }: { doc: TiptapDoc }) {
  return (
    <div className="space-y-1 text-base leading-relaxed">
      {doc.content.map((node, idx) => renderBlock(node, `pdoc-${idx}`))}
    </div>
  );
}
