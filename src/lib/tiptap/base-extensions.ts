import { mergeAttributes, Node } from "@tiptap/core";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import StarterKit from "@tiptap/starter-kit";

export const BaseFieldNode = Node.create({
  name: "field",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      key: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-field-key") ?? "",
        renderHTML: (attributes) => ({
          "data-field-key": String(attributes.key ?? ""),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-field-key]" }];
  },

  renderHTML({ HTMLAttributes }) {
    const key = String(HTMLAttributes["data-field-key"] ?? "");
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        class: "tiptap-field-chip",
      }),
      `{{${key}}}`,
    ];
  },
});

export function getBaseTiptapExtensions() {
  return [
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
    BaseFieldNode,
  ];
}
