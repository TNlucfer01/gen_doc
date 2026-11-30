"use client";

import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import {
  clearLocalDraft,
  parseLocalDraft,
  readRawLocalDraft,
  subscribeLocalDraft,
  writeLocalDraft,
} from "@/lib/tiptap/draft-storage";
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
  draftStorageKey?: string;
  autosaveMs?: number;
  retryMs?: number;
  onChange?: (doc: TiptapDoc) => void;
  onAutosave?: (doc: TiptapDoc) => Promise<void> | void;
  className?: string;
}

export function TiptapEditor({
  initialContent,
  fields = EMPTY_FIELDS,
  editable = true,
  highlightMissingMarkers = false,
  draftStorageKey,
  autosaveMs = 1500,
  retryMs = 5000,
  onChange,
  onAutosave,
  className,
}: TiptapEditorProps) {
  const onChangeRef = useRef(onChange);
  const onAutosaveRef = useRef(onAutosave);
  const draftStorageKeyRef = useRef(draftStorageKey);
  const retryMsRef = useRef(retryMs);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingDocRef = useRef<TiptapDoc | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [hasEdited, setHasEdited] = useState(false);
  const [dismissedRecovery, setDismissedRecovery] = useState(false);

  const subscribeDraft = useCallback(
    (cb: () => void) => subscribeLocalDraft(draftStorageKey, cb),
    [draftStorageKey],
  );
  const rawStoredDraft = useSyncExternalStore(
    subscribeDraft,
    () => readRawLocalDraft(draftStorageKey),
    () => null,
  );
  const recoveredDraft = useMemo(() => {
    if (hasEdited || dismissedRecovery || !editable || !draftStorageKey) {
      return null;
    }
    const parsed = parseLocalDraft(rawStoredDraft);
    if (!parsed) {
      return null;
    }
    const baseline = JSON.stringify(sanitizeTiptapDoc(initialContent));
    return JSON.stringify(parsed.content) !== baseline ? parsed.content : null;
  }, [hasEdited, dismissedRecovery, editable, draftStorageKey, rawStoredDraft, initialContent]);

  useEffect(() => {
    onChangeRef.current = onChange;
    onAutosaveRef.current = onAutosave;
    draftStorageKeyRef.current = draftStorageKey;
    retryMsRef.current = retryMs;
  }, [onChange, onAutosave, draftStorageKey, retryMs]);

  const flushAutosaveRef = useRef<(docToSave: TiptapDoc) => Promise<void>>(async () => {});

  useEffect(() => {
    const flush = async (docToSave: TiptapDoc) => {
      if (!onAutosaveRef.current) return;
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      setSaveState("saving");
      try {
        await onAutosaveRef.current(docToSave);
        pendingDocRef.current = null;
        clearLocalDraft(draftStorageKeyRef.current);
        setSaveState("saved");
      } catch {
        pendingDocRef.current = docToSave;
        setSaveState("error");
        retryTimerRef.current = setTimeout(() => {
          const pending = pendingDocRef.current;
          if (pending) {
            void flush(pending);
          }
        }, retryMsRef.current);
      }
    };

    flushAutosaveRef.current = flush;

    function handleOnline() {
      const pending = pendingDocRef.current;
      if (pending) {
        void flush(pending);
      }
    }

    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("online", handleOnline);
    };
  }, []);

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
      setHasEdited(true);
      writeLocalDraft(draftStorageKeyRef.current, sanitized);
      onChangeRef.current?.(sanitized);

      if (onAutosaveRef.current) {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
        }
        pendingDocRef.current = sanitized;
        setSaveState("saving");
        timerRef.current = setTimeout(() => {
          void flushAutosaveRef.current(sanitized);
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
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
    };
  }, []);

  function handleRestoreDraft() {
    if (!editor || !recoveredDraft) return;
    editor.commands.setContent(recoveredDraft, { emitUpdate: false });
    setHasEdited(true);
    setDismissedRecovery(true);
    onChangeRef.current?.(recoveredDraft);
    if (onAutosaveRef.current) {
      pendingDocRef.current = recoveredDraft;
      void flushAutosaveRef.current(recoveredDraft);
    }
  }

  function handleDiscardDraft() {
    setDismissedRecovery(true);
    clearLocalDraft(draftStorageKey);
  }

  return (
    <FieldOptionsContext.Provider value={fieldsByKey}>
      <div
        className={cn(
          "mx-auto w-full max-w-[820px] overflow-hidden rounded-xl border border-border bg-white shadow-sm",
          className,
        )}
      >
        {recoveredDraft ? (
          <div
            role="status"
            data-testid="local-draft-recovery-banner"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-950"
          >
            <span>An unsaved local draft was recovered from this browser.</span>
            <div className="flex items-center gap-2">
              <Button type="button" size="xs" variant="outline" onClick={handleRestoreDraft}>
                Restore draft
              </Button>
              <Button type="button" size="xs" variant="ghost" onClick={handleDiscardDraft}>
                Discard
              </Button>
            </div>
          </div>
        ) : null}
        {editable ? <EditorToolbar editor={editor} fields={fields} /> : null}
        <EditorContent editor={editor} />
        {onAutosave ? (
          <div
            data-testid="editor-save-status"
            className="flex items-center justify-end border-t border-border bg-zinc-50 px-4 py-1.5 text-xs text-muted-foreground"
          >
            {saveState === "saving" ? "Saving..." : null}
            {saveState === "saved" ? "Saved" : null}
            {saveState === "error" ? (
              <span className="font-medium text-amber-700">
                Not saved — retrying (draft kept locally)
              </span>
            ) : null}
            {saveState === "idle" ? "All changes saved" : null}
          </div>
        ) : null}
      </div>
    </FieldOptionsContext.Provider>
  );
}
