import { DiagnosticPopover } from "@sushichan044/kg-viewer";
import type {
  ManuscriptNotation as Notation,
  ManuscriptResults,
  SourcePosition,
} from "@sushichan044/kg-viewer";
import { ManuscriptKit, toManuscriptContent } from "@sushichan044/kg-viewer/tiptap";
import type { HoveredDiagnostics } from "@sushichan044/kg-viewer/tiptap";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useImperativeHandle, useState } from "react";
import type { Ref } from "react";

const starterKit = StarterKit.configure({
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
});

export type ManuscriptEditorHandle = Readonly<{
  /**
   * Selects the text of the diagnostic and scrolls to it.
   */
  selectDiagnostic: (id: string) => void;
  /**
   * Applies the edit that the diagnostic offers.
   */
  fixDiagnostic: (id: string) => void;
  /**
   * Fixes everything that is safe to fix. One undo restores the text.
   */
  fixAllDiagnostics: () => void;
  setNotation: (notation: Notation) => void;
}>;

type ManuscriptEditorProps = Readonly<{
  initialSource: string;
  initialNotation: Notation;
  /**
   * Read once, when the editor is created.
   */
  onSourceChange: (source: string) => void;
  /**
   * Read once, when the editor is created.
   */
  onCaretChange?: (caret: SourcePosition) => void;
  /**
   * Read once, when the editor is created.
   */
  results: ManuscriptResults;
  ref?: Ref<ManuscriptEditorHandle>;
}>;

export function ManuscriptEditor({
  initialSource,
  initialNotation,
  onSourceChange,
  onCaretChange,
  results,
  ref,
}: ManuscriptEditorProps) {
  const [hovered, setHovered] = useState<HoveredDiagnostics | null>(null);
  const [extensions] = useState(() => [
    starterKit,
    ManuscriptKit.configure({
      manuscriptNotation: { notation: initialNotation, dimMarkers: true },
      manuscriptUpdate: { onSourceChange, onCaretChange: onCaretChange ?? null },
      manuscriptDiagnostics: { results, onHover: setHovered },
    }),
  ]);
  const [initialContent] = useState(() => toManuscriptContent(initialSource));
  const editor = useEditor({
    extensions,
    content: initialContent,
    autofocus: initialSource === "" ? "start" : false,
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: {
        class: "manuscript-editor",
        role: "textbox",
        "aria-label": "原稿本文",
        "aria-multiline": "true",
        spellcheck: "false",
      },
      handleKeyDown: (_view, event) => {
        if (event.key.toLowerCase() !== "s" || !(event.metaKey || event.ctrlKey)) return false;
        // The draft is saved on its own, so keep the browser from saving the page.
        event.preventDefault();
        return true;
      },
    },
  });

  useImperativeHandle(
    ref,
    () => ({
      selectDiagnostic: (id) => {
        // The focus command waits for the next frame, but the caret is reported only while focused.
        editor.view.focus();
        editor.commands.selectManuscriptDiagnostic(id);
      },
      fixDiagnostic: (id) => {
        editor.chain().focus().fixManuscriptDiagnostic(id).run();
      },
      fixAllDiagnostics: () => {
        editor.chain().focus().fixAllManuscriptDiagnostics().run();
      },
      setNotation: (notation) => {
        editor.commands.setManuscriptNotation(notation);
      },
    }),
    [editor],
  );

  return (
    <div className="novel-editor-surface">
      <EditorContent editor={editor} />
      {hovered && (
        <DiagnosticPopover
          {...hovered}
          onClose={() => {
            setHovered(null);
          }}
          onFix={({ id }) => {
            editor.chain().focus().fixManuscriptDiagnostic(id).run();
          }}
        />
      )}
    </div>
  );
}
