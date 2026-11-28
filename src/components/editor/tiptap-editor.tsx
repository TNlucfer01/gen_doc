"use client";

import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useMemo, useRef, useState } from "react";
import { MissingMarkerHighlight } from "@/lib/tiptap/missing-marker-highlight";
import { sanitizePastedHtml, sanitizeTiptapDoc, type TiptapDoc } from "@/lib/tiptap/schema";
import { cn } from "@/lib/utils";
import { EditorToolbar } from "./editor-toolbar";
import { FieldNode, FieldOptionsContext, type EditorFieldOption } from "./field-node";
import { FieldSuggestionExtension, setEditorFieldOptions } from "./field-suggestion";

const EMPTY_FIELDS: EditorFieldOption[] = [];

interface TiptapEditorProps {
  initialContent: TiptapDoc;
  fields?: EditorFieldOption[];
  editable?: boolean;
  highlightMissingMarkers?: boolean;
  autosaveMs?: number;
  onChange?: (doc: TiptapDoc) => void;
  onAutosave?: (doc: TiptapDoc) => Promise<void> | void;
  className?: string;
}

export function TiptapEditor({
  initialContent,
  fields = EMPTY_FIELDS,
  editable = true,
  highlightMissingMarkers = false,
  autosaveMs = 1500,
  onChange,
  onAutosave,
  className,
}: TiptapEditorProps) {
  const onChangeRef = useRef(onChange);
  const onAutosaveRef = useRef(onAutosave);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    onChangeRef.current = onChange;
    onAutosaveRef.current = onAutosave;
  }, [onChange, onAutosave]);

  const fieldsByKey = useMemo(() => {
    const map = new Map<string, EditorFieldOption>();
    for (const field of fields) {
      map.set(field.key, field);
    }
    return map;
  }, [fields]);

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: false,
        link: {
          openOnClick: false,
          autolink: true,
        },
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      FieldNode,
      FieldSuggestionExtension,
      ...(highlightMissingMarkers ? [MissingMarkerHighlight] : []),
    ],
    [highlightMissingMarkers],
  );

  const editor = useEditor({
    immediatelyRender: false,
    editable,
    extensions,
    content: sanitizeTiptapDoc(initialContent),
    editorProps: {
      transformPastedHTML: sanitizePastedHtml,
      attributes: {
        class:
          "prose prose-zinc max-w-none min-h-[420px] px-8 py-6 focus:outline-none [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-zinc-300 [&_td]:p-2 [&_th]:border [&_th]:border-zinc-300 [&_th]:bg-zinc-50 [&_th]:p-2 [&_th]:text-left [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-2",
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      const sanitized = sanitizeTiptapDoc(currentEditor.getJSON());
      onChangeRef.current?.(sanitized);

      if (onAutosaveRef.current) {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
        }
        setSaveState("saving");
        timerRef.current = setTimeout(async () => {
          try {
            await onAutosaveRef.current?.(sanitized);
            setSaveState("saved");
          } catch {
            setSaveState("error");
          }
        }, autosaveMs);
      }
    },
  });

  useEffect(() => {
    if (!editor) return;
    setEditorFieldOptions(editor, fields);
    if (editor.isEditable !== editable) {
      editor.setEditable(editable, false);
    }
  }, [editor, fields, editable]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  return (
    <FieldOptionsContext.Provider value={fieldsByKey}>
      <div
        className={cn(
          "mx-auto w-full max-w-[820px] overflow-hidden rounded-xl border border-border bg-white shadow-sm",
          className,
        )}
      >
        {editable ? <EditorToolbar editor={editor} fields={fields} /> : null}
        <EditorContent editor={editor} />
        {onAutosave ? (
          <div className="flex items-center justify-end border-t border-border bg-zinc-50 px-4 py-1.5 text-xs text-muted-foreground">
            {saveState === "saving" ? "Saving..." : null}
            {saveState === "saved" ? "Saved" : null}
            {saveState === "error" ? (
              <span className="text-red-600">Autosave failed — please save manually</span>
            ) : null}
            {saveState === "idle" ? "All changes saved" : null}
          </div>
        ) : null}
      </div>
    </FieldOptionsContext.Provider>
  );
}
