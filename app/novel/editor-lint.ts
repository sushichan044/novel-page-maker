import type { ManuscriptDiagnostic } from "@sushichan044/kg-core";
import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

import { sourcePositions } from "./editor-source";

const lintKey = new PluginKey<DecorationSet>("kg-lint");

export function applyDiagnostics(view: EditorView, diagnostics: readonly ManuscriptDiagnostic[]) {
  const { doc, tr } = view.state;
  const positions = diagnostics.length === 0 ? [] : sourcePositions(doc);

  const markers = diagnostics.flatMap(({ range, severity, id }) => {
    const from = positions[range.source.start];
    const to = positions[range.source.end];
    if (from === undefined || to === undefined) return [];
    const className = `manuscript-lint-${severity}`;
    if (from === to)
      return [
        Decoration.widget(from, () => {
          const marker = document.createElement("span");
          marker.className = `${className} manuscript-lint-point`;
          marker.dataset["lintId"] = id;
          marker.setAttribute("aria-hidden", "true");
          return marker;
        }),
      ];
    return [Decoration.inline(from, to, { class: className, "data-lint-id": id })];
  });
  view.dispatch(
    tr.setMeta(lintKey, DecorationSet.create(doc, markers)).setMeta("addToHistory", false),
  );
}

export const ManuscriptLint = Extension.create({
  name: "manuscriptLint",
  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: lintKey,
        state: {
          init: () => DecorationSet.empty,
          apply(transaction, decorations) {
            if (transaction.docChanged) return DecorationSet.empty;
            const next: unknown = transaction.getMeta(lintKey);
            return next instanceof DecorationSet ? next : decorations;
          },
        },
        props: {
          decorations: (state) => lintKey.getState(state),
        },
      }),
    ];
  },
});
