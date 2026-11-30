"use client";

import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from "@tiptap/react";
import { createContext, useContext } from "react";
import { BaseFieldNode } from "@/lib/tiptap/base-extensions";
import { cn } from "@/lib/utils";

export interface EditorFieldOption {
  key: string;
  label: string;
  archived?: boolean;
}

export const FieldOptionsContext = createContext<ReadonlyMap<string, EditorFieldOption>>(new Map());

function FieldChipView({ node, selected }: NodeViewProps) {
  const key = String(node.attrs.key ?? "");
  const fieldsByKey = useContext(FieldOptionsContext);
  const field = fieldsByKey.get(key);
  const isMissingOrArchived = !field || Boolean(field.archived);
  const displayLabel = field?.label ?? key;

  return (
    <NodeViewWrapper
      as="span"
      data-field-key={key}
      title={
        isMissingOrArchived
          ? `Field "{{${key}}}" is archived or unknown — renders as [${displayLabel}]`
          : `Field: {{${key}}}`
      }
      className={cn(
        "mx-0.5 inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium align-baseline select-none",
        isMissingOrArchived
          ? "border border-amber-500 bg-amber-50 text-amber-900 ring-1 ring-amber-400"
          : "border border-blue-200 bg-blue-50 text-blue-800",
        selected ? "ring-2 ring-blue-500" : "",
      )}
    >
      {displayLabel}
    </NodeViewWrapper>
  );
}

export const FieldNode = BaseFieldNode.extend({
  addNodeView() {
    return ReactNodeViewRenderer(FieldChipView);
  },
});
