"use client";

import { Extension, type Editor } from "@tiptap/core";
import Suggestion, { type SuggestionProps } from "@tiptap/suggestion";
import type { EditorFieldOption } from "./field-node";

const editorFieldsRegistry = new WeakMap<Editor, EditorFieldOption[]>();

export function setEditorFieldOptions(editor: Editor, fields: EditorFieldOption[]) {
  editorFieldsRegistry.set(editor, fields);
}

export const FieldSuggestionExtension = Extension.create({
  name: "fieldSuggestion",

  addProseMirrorPlugins() {
    return [
      Suggestion<EditorFieldOption>({
        editor: this.editor,
        char: "{{",
        allowSpaces: false,
        items: ({ editor, query }) => {
          const q = query.trim().toLowerCase();
          const fields = editorFieldsRegistry.get(editor) ?? [];
          return fields
            .filter((field) => !field.archived)
            .filter(
              (field) =>
                field.key.toLowerCase().includes(q) || field.label.toLowerCase().includes(q),
            )
            .slice(0, 12);
        },
        command: ({ editor, range, props }) => {
          editor
            .chain()
            .focus()
            .deleteRange(range)
            .insertContent({
              type: "field",
              attrs: { key: props.key },
            })
            .insertContent(" ")
            .run();
        },
        render: () => {
          let container: HTMLDivElement | null = null;
          let selectedIndex = 0;
          let currentProps: SuggestionProps<EditorFieldOption> | null = null;
          let unmountPosition: (() => void) | null = null;

          function renderItems() {
            if (!container || !currentProps) return;
            const props = currentProps;
            container.innerHTML = "";

            if (props.items.length === 0) {
              const empty = document.createElement("div");
              empty.className = "px-3 py-2 text-xs text-zinc-500";
              empty.textContent = "No matching fields";
              container.appendChild(empty);
              return;
            }

            props.items.forEach((item, index) => {
              const button = document.createElement("button");
              button.type = "button";
              button.className = `flex w-full items-center justify-between gap-3 rounded px-2.5 py-1.5 text-left text-xs ${
                index === selectedIndex
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-800 hover:bg-zinc-100"
              }`;
              const labelSpan = document.createElement("span");
              labelSpan.className = "font-medium";
              labelSpan.textContent = item.label;

              const keyCode = document.createElement("code");
              keyCode.className = index === selectedIndex ? "text-zinc-300" : "text-zinc-500";
              keyCode.textContent = `{{${item.key}}}`;

              button.appendChild(labelSpan);
              button.appendChild(keyCode);
              button.addEventListener("mousedown", (event) => {
                event.preventDefault();
                props.command(item);
              });
              container?.appendChild(button);
            });
          }

          return {
            onStart: (props) => {
              currentProps = props;
              selectedIndex = 0;
              container = document.createElement("div");
              container.setAttribute("role", "listbox");
              container.setAttribute("aria-label", "Insert field suggestion");
              container.className =
                "z-50 max-h-60 w-72 overflow-y-auto rounded-lg border border-zinc-200 bg-white p-1 shadow-lg";
              renderItems();
              unmountPosition = props.mount(container);
            },
            onUpdate: (props) => {
              currentProps = props;
              selectedIndex = 0;
              renderItems();
            },
            onKeyDown: ({ event }) => {
              if (!currentProps || currentProps.items.length === 0) {
                return false;
              }
              if (event.key === "ArrowDown") {
                selectedIndex = (selectedIndex + 1) % currentProps.items.length;
                renderItems();
                return true;
              }
              if (event.key === "ArrowUp") {
                selectedIndex =
                  (selectedIndex - 1 + currentProps.items.length) % currentProps.items.length;
                renderItems();
                return true;
              }
              if (event.key === "Enter") {
                const chosen = currentProps.items[selectedIndex];
                if (chosen) {
                  currentProps.command(chosen);
                  return true;
                }
              }
              if (event.key === "Escape") {
                unmountPosition?.();
                return true;
              }
              return false;
            },
            onExit: () => {
              unmountPosition?.();
              unmountPosition = null;
              container = null;
              currentProps = null;
            },
          };
        },
      }),
    ];
  },
});
