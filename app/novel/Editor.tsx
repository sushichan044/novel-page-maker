import type { ManuscriptDiagnostic } from "@sushichan044/kg-core";
import { Fragment, Slice } from "@tiptap/pm/model";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState } from "react";

import { applyDiagnostics, ManuscriptLint } from "./editor-lint";
import { readSource, sourceDocument, sourceLines, sourcePositions } from "./editor-source";

const extensions = [
  StarterKit.configure({
    blockquote: false,
    bold: false,
    bulletList: false,
    code: false,
    codeBlock: false,
    heading: false,
    horizontalRule: false,
    italic: false,
    link: false,
    listItem: false,
    listKeymap: false,
    orderedList: false,
    strike: false,
    underline: false,
  }),
  ManuscriptLint,
];

function lintTarget(event: Event) {
  if (!(event.target instanceof Element)) return null;
  const marker = event.target.closest<HTMLElement>("[data-lint-id]");
  const id = marker?.dataset["lintId"];
  if (marker === null || id === undefined) return null;
  const bounds = marker.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  return {
    id,
    position: {
      left: Math.max(
        8,
        Math.min(bounds.left, viewportWidth - Math.min(304, viewportWidth - 16) - 8),
      ),
      ...(bounds.bottom > viewportHeight - 110
        ? { bottom: viewportHeight - bounds.top + 6 }
        : { top: bounds.bottom + 6 }),
    },
  };
}

type ManuscriptEditorProps = Readonly<{
  initialSource: string;
  onSourceChange: (source: string) => void;
  onComposingChange?: (composing: boolean) => void;
  diagnostics: readonly ManuscriptDiagnostic[];
  selection: Readonly<{ diagnostic: ManuscriptDiagnostic }> | null;
}>;

export function ManuscriptEditor({
  initialSource,
  onSourceChange,
  onComposingChange,
  diagnostics,
  selection,
}: ManuscriptEditorProps) {
  const [hovered, setHovered] = useState<ReturnType<typeof lintTarget>>(null);
  const [initialContent] = useState(() => sourceDocument(initialSource));
  const compositionEndTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const editor = useEditor({
    extensions,
    content: initialContent,
    autofocus: initialSource === "" ? "start" : false,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: {
        class: "manuscript-editor",
        role: "textbox",
        "aria-label": "原稿本文",
        "aria-multiline": "true",
        spellcheck: "false",
      },
      handlePaste(view, event) {
        const source = event.clipboardData?.getData("text/plain");
        if (source === undefined || source === "") return true;
        const { schema } = view.state;
        const paragraphs = sourceLines(source).map((line) =>
          schema.node("paragraph", null, line === "" ? undefined : schema.text(line)),
        );
        view.dispatch(
          view.state.tr
            .replaceSelection(Slice.maxOpen(Fragment.fromArray(paragraphs)))
            .setMeta("paste", true)
            .setMeta("uiEvent", "paste")
            .scrollIntoView(),
        );
        return true;
      },
      handleDOMEvents: {
        pointerover(_view, event) {
          if (event.pointerType !== "touch") setHovered(lintTarget(event));
          return false;
        },
        pointerleave(_view, event) {
          if (event.pointerType !== "touch") setHovered(null);
          return false;
        },
        pointerup(_view, event) {
          if (event.pointerType === "touch") setHovered(lintTarget(event));
          return false;
        },
        compositionstart() {
          clearTimeout(compositionEndTimer.current);
          onComposingChange?.(true);
          return false;
        },
        compositionend(view) {
          clearTimeout(compositionEndTimer.current);
          // Publish the final document after ProseMirror processes compositionend.
          compositionEndTimer.current = setTimeout(() => {
            onSourceChange(readSource(view.state.doc));
            onComposingChange?.(false);
          }, 0);
          return false;
        },
      },
    },
    onUpdate: ({ editor: updatedEditor }) => {
      if (!updatedEditor.view.composing) onSourceChange(readSource(updatedEditor.state.doc));
    },
  });

  useEffect(
    () => () => {
      clearTimeout(compositionEndTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (editor === null || editor.isDestroyed || editor.view.composing) return;
    applyDiagnostics(editor.view, diagnostics);
  }, [diagnostics, editor]);

  useEffect(() => {
    if (editor === null || editor.isDestroyed || selection === null || editor.view.composing)
      return;
    const positions = sourcePositions(editor.state.doc);
    const { start, end } = selection.diagnostic.range.source;
    const from = positions[start];
    const to = positions[end];
    if (from === undefined || to === undefined) return;
    editor.chain().focus().setTextSelection({ from, to }).scrollIntoView().run();
  }, [editor, selection]);

  const hoveredDiagnostic = diagnostics.find(({ id }) => id === hovered?.id);
  useEffect(() => {
    if (hoveredDiagnostic === undefined) return;
    const clear = () => {
      setHovered(null);
    };
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") clear();
    };
    window.addEventListener("scroll", clear, true);
    window.addEventListener("resize", clear);
    window.addEventListener("keydown", dismiss);
    return () => {
      window.removeEventListener("scroll", clear, true);
      window.removeEventListener("resize", clear);
      window.removeEventListener("keydown", dismiss);
    };
  }, [hoveredDiagnostic]);

  return (
    <div className="novel-editor-surface">
      <EditorContent editor={editor} />
      {hovered && hoveredDiagnostic && (
        <div className="novel-lint-tooltip" role="tooltip" style={hovered.position}>
          {hoveredDiagnostic.message}
        </div>
      )}
    </div>
  );
}
