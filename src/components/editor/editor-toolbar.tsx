"use client";

import type { Editor } from "@tiptap/react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Braces,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Redo2,
  Table2,
  Underline,
  Undo2,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isSafeHref } from "@/lib/tiptap/schema";
import { cn } from "@/lib/utils";
import type { EditorFieldOption } from "./field-node";

interface ToolButtonProps {
  active?: boolean;
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}

function ToolButton({ active, label, disabled, onClick, children }: ToolButtonProps) {
  return (
    <Button
      type="button"
      variant={active ? "secondary" : "ghost"}
      size="icon-sm"
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(active ? "bg-zinc-200 text-zinc-900" : "")}
    >
      {children}
    </Button>
  );
}

interface EditorToolbarProps {
  editor: Editor | null;
  fields: EditorFieldOption[];
  disabled?: boolean;
}

export function EditorToolbar({ editor, fields, disabled = false }: EditorToolbarProps) {
  const [fieldMenuOpen, setFieldMenuOpen] = useState(false);
  const [fieldQuery, setFieldQuery] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);

  if (!editor) {
    return null;
  }

  const activeFields = fields.filter((field) => !field.archived);
  const filteredFields = activeFields.filter((field) => {
    const q = fieldQuery.trim().toLowerCase();
    return (
      q.length === 0 || field.label.toLowerCase().includes(q) || field.key.toLowerCase().includes(q)
    );
  });

  function handleInsertField(key: string) {
    if (!editor || disabled) return;
    editor
      .chain()
      .focus()
      .insertContent({ type: "field", attrs: { key } })
      .insertContent(" ")
      .run();
    setFieldMenuOpen(false);
    setFieldQuery("");
  }

  function handleApplyLink() {
    if (!editor || disabled) return;
    setLinkError(null);
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
      setLinkOpen(false);
      return;
    }
    if (!isSafeHref(trimmed)) {
      setLinkError("URL must start with https://, http://, mailto:, or /.");
      return;
    }
    editor.chain().focus().setLink({ href: trimmed }).run();
    setLinkOpen(false);
    setLinkUrl("");
  }

  return (
    <div className="relative border-b border-border bg-zinc-50 p-2">
      <div className="flex flex-wrap items-center gap-1">
        <ToolButton
          label="Heading 1"
          disabled={disabled}
          active={editor.isActive("heading", { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          <Heading1 className="size-4" />
        </ToolButton>
        <ToolButton
          label="Heading 2"
          disabled={disabled}
          active={editor.isActive("heading", { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="size-4" />
        </ToolButton>
        <ToolButton
          label="Heading 3"
          disabled={disabled}
          active={editor.isActive("heading", { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 className="size-4" />
        </ToolButton>

        <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

        <ToolButton
          label="Bold"
          disabled={disabled}
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="size-4" />
        </ToolButton>
        <ToolButton
          label="Italic"
          disabled={disabled}
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="size-4" />
        </ToolButton>
        <ToolButton
          label="Underline"
          disabled={disabled}
          active={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <Underline className="size-4" />
        </ToolButton>

        <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

        <ToolButton
          label="Bullet list"
          disabled={disabled}
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="size-4" />
        </ToolButton>
        <ToolButton
          label="Ordered list"
          disabled={disabled}
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="size-4" />
        </ToolButton>

        <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

        <ToolButton
          label="Align left"
          disabled={disabled}
          active={editor.isActive({ textAlign: "left" })}
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
        >
          <AlignLeft className="size-4" />
        </ToolButton>
        <ToolButton
          label="Align center"
          disabled={disabled}
          active={editor.isActive({ textAlign: "center" })}
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
        >
          <AlignCenter className="size-4" />
        </ToolButton>
        <ToolButton
          label="Align right"
          disabled={disabled}
          active={editor.isActive({ textAlign: "right" })}
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
        >
          <AlignRight className="size-4" />
        </ToolButton>

        <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

        <ToolButton
          label="Insert link"
          disabled={disabled}
          active={editor.isActive("link")}
          onClick={() => {
            setLinkUrl(String(editor.getAttributes("link").href ?? ""));
            setLinkOpen((prev) => !prev);
            setFieldMenuOpen(false);
          }}
        >
          <Link2 className="size-4" />
        </ToolButton>

        <ToolButton
          label="Insert table"
          disabled={disabled}
          active={editor.isActive("table")}
          onClick={() =>
            editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
        >
          <Table2 className="size-4" />
        </ToolButton>

        {editor.isActive("table") ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={disabled}
              onClick={() => editor.chain().focus().addRowAfter().run()}
            >
              +Row
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={disabled}
              onClick={() => editor.chain().focus().addColumnAfter().run()}
            >
              +Col
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={disabled}
              onClick={() => editor.chain().focus().deleteTable().run()}
            >
              Del table
            </Button>
          </>
        ) : null}

        <ToolButton
          label="Horizontal rule"
          disabled={disabled}
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          <Minus className="size-4" />
        </ToolButton>

        <ToolButton
          label="Undo"
          disabled={disabled}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo2 className="size-4" />
        </ToolButton>
        <ToolButton
          label="Redo"
          disabled={disabled}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo2 className="size-4" />
        </ToolButton>

        <div className="relative ml-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => {
              setFieldMenuOpen((prev) => !prev);
              setLinkOpen(false);
            }}
            className="gap-1.5"
          >
            <Braces className="size-3.5" />
            Insert field
          </Button>

          {fieldMenuOpen ? (
            <div className="absolute right-0 z-40 mt-1 w-72 rounded-lg border border-border bg-white p-2 shadow-lg">
              <Input
                value={fieldQuery}
                onChange={(event) => setFieldQuery(event.target.value)}
                placeholder="Search fields..."
                aria-label="Search fields to insert"
                className="mb-2"
              />
              <div className="max-h-56 space-y-0.5 overflow-y-auto">
                {filteredFields.length === 0 ? (
                  <p className="px-2 py-1.5 text-xs text-muted-foreground">No matching fields</p>
                ) : (
                  filteredFields.map((field) => (
                    <button
                      key={field.key}
                      type="button"
                      onClick={() => handleInsertField(field.key)}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs hover:bg-zinc-100"
                    >
                      <span className="font-medium text-zinc-900">{field.label}</span>
                      <code className="text-zinc-500">{`{{${field.key}}}`}</code>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {linkOpen ? (
        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-border pt-2">
          <Input
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
            placeholder="https://..."
            aria-label="Link URL"
            className="max-w-xs"
          />
          <Button type="button" size="sm" onClick={handleApplyLink}>
            Apply
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              editor.chain().focus().unsetLink().run();
              setLinkOpen(false);
            }}
          >
            Remove
          </Button>
          {linkError ? (
            <p role="alert" className="text-xs text-red-600">
              {linkError}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
