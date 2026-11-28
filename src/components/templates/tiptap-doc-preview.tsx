import type { ReactNode } from "react";
import { buildSampleFieldLabel } from "@/lib/templates";
import { isSafeHref, type TiptapDoc, type TiptapMark, type TiptapNode } from "@/lib/tiptap/schema";
import type { FieldDefinitionDto } from "@/server/dal/dto";

interface TiptapDocPreviewProps {
  doc: TiptapDoc;
  fields: ReadonlyArray<Pick<FieldDefinitionDto, "key" | "label" | "defaultValue" | "type">>;
}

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
            className="text-blue-600 underline"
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

function renderInlineNodes(
  nodes: TiptapNode[] | undefined,
  fieldsByKey: ReadonlyMap<
    string,
    Pick<FieldDefinitionDto, "key" | "label" | "defaultValue" | "type">
  >,
  keyPrefix: string,
): ReactNode {
  if (!nodes || nodes.length === 0) {
    return null;
  }

  return nodes.map((node, index) => {
    const nodeKey = `${keyPrefix}-${index}`;
    if (node.type === "text") {
      return <span key={nodeKey}>{applyMarks(node.text ?? "", node.marks, nodeKey)}</span>;
    }
    if (node.type === "hardBreak") {
      return <br key={nodeKey} />;
    }
    if (node.type === "field") {
      const fieldKey = String(node.attrs?.key ?? "");
      const sample = buildSampleFieldLabel(fieldKey, fieldsByKey);
      return (
        <span
          key={nodeKey}
          className="rounded bg-blue-50 px-1 py-0.5 text-blue-900 underline decoration-blue-300 decoration-dotted"
          title={`Sample value for {{${fieldKey}}}`}
        >
          {sample}
        </span>
      );
    }
    return null;
  });
}

function renderBlockNode(
  node: TiptapNode,
  fieldsByKey: ReadonlyMap<
    string,
    Pick<FieldDefinitionDto, "key" | "label" | "defaultValue" | "type">
  >,
  keyPrefix: string,
): ReactNode {
  const align =
    typeof node.attrs?.textAlign === "string"
      ? (node.attrs.textAlign as "left" | "center" | "right" | "justify")
      : undefined;
  const style = align ? { textAlign: align } : undefined;

  switch (node.type) {
    case "heading": {
      const level = Number(node.attrs?.level ?? 2);
      const inline = renderInlineNodes(node.content, fieldsByKey, keyPrefix);
      if (level === 1) {
        return (
          <h1 key={keyPrefix} style={style} className="mb-3 text-2xl font-bold text-zinc-900">
            {inline}
          </h1>
        );
      }
      if (level === 3) {
        return (
          <h3
            key={keyPrefix}
            style={style}
            className="mt-4 mb-1.5 text-lg font-semibold text-zinc-900"
          >
            {inline}
          </h3>
        );
      }
      return (
        <h2 key={keyPrefix} style={style} className="mt-5 mb-2 text-xl font-semibold text-zinc-900">
          {inline}
        </h2>
      );
    }
    case "paragraph":
      return (
        <p key={keyPrefix} style={style} className="my-2 leading-relaxed text-zinc-800">
          {renderInlineNodes(node.content, fieldsByKey, keyPrefix) ?? "\u00a0"}
        </p>
      );
    case "bulletList":
      return (
        <ul key={keyPrefix} className="my-2 list-disc space-y-1 pl-6 text-zinc-800">
          {node.content?.map((child, idx) =>
            renderBlockNode(child, fieldsByKey, `${keyPrefix}-li-${idx}`),
          )}
        </ul>
      );
    case "orderedList":
      return (
        <ol key={keyPrefix} className="my-2 list-decimal space-y-1 pl-6 text-zinc-800">
          {node.content?.map((child, idx) =>
            renderBlockNode(child, fieldsByKey, `${keyPrefix}-li-${idx}`),
          )}
        </ol>
      );
    case "listItem":
      return (
        <li key={keyPrefix}>
          {node.content?.map((child, idx) =>
            renderBlockNode(child, fieldsByKey, `${keyPrefix}-c-${idx}`),
          )}
        </li>
      );
    case "blockquote":
      return (
        <blockquote
          key={keyPrefix}
          className="my-3 border-l-4 border-zinc-300 pl-4 italic text-zinc-700"
        >
          {node.content?.map((child, idx) =>
            renderBlockNode(child, fieldsByKey, `${keyPrefix}-bq-${idx}`),
          )}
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
                          renderBlockNode(
                            child,
                            fieldsByKey,
                            `${keyPrefix}-cell-${rIdx}-${cIdx}-${idx}`,
                          ),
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

export function TiptapDocPreview({ doc, fields }: TiptapDocPreviewProps) {
  const fieldsByKey = new Map(fields.map((field) => [field.key, field]));

  return (
    <div data-testid="template-sample-preview" className="space-y-1 text-sm">
      {doc.content.map((node, index) => renderBlockNode(node, fieldsByKey, `block-${index}`))}
    </div>
  );
}
