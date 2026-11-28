import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

const MARKER_REGEX = /\[[^\[\]\n]{1,60}\]/g;
const missingMarkerPluginKey = new PluginKey("missingMarkerHighlight");

function buildMissingMarkerDecorations(doc: Parameters<typeof DecorationSet.create>[0]) {
  const decorations: Decoration[] = [];

  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) {
      return;
    }

    MARKER_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = MARKER_REGEX.exec(node.text)) !== null) {
      const from = pos + match.index;
      const to = from + match[0].length;
      decorations.push(
        Decoration.inline(from, to, {
          class:
            "rounded bg-amber-100 px-1 py-0.5 font-medium text-amber-950 ring-1 ring-amber-300",
        }),
      );
    }
  });

  return DecorationSet.create(doc, decorations);
}

export const MissingMarkerHighlight = Extension.create({
  name: "missingMarkerHighlight",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: missingMarkerPluginKey,
        state: {
          init: (_config, state) => buildMissingMarkerDecorations(state.doc),
          apply: (tr, oldSet) => (tr.docChanged ? buildMissingMarkerDecorations(tr.doc) : oldSet),
        },
        props: {
          decorations(state) {
            return missingMarkerPluginKey.getState(state);
          },
        },
      }),
    ];
  },
});
