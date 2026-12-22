import { DiagnosticPopover } from "@sushichan044/kg-viewer";
import type { ManuscriptResults } from "@sushichan044/kg-viewer";
import {
  ManuscriptDiagnostics,
  ManuscriptUpdate,
  PlainText,
  toManuscriptContent,
} from "@sushichan044/kg-viewer/tiptap";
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
}>;

type ManuscriptEditorProps = Readonly<{
  initialSource: string;
  /**
   * Read once, when the editor is created.
   */
  onSourceChange: (source: string) => void;
  /**
   * Read once, when the editor is created.
   */
  results: ManuscriptResults;
  ref?: Ref<ManuscriptEditorHandle>;
}>;

export function ManuscriptEditor({
  initialSource,
  onSourceChange,
  results,
  ref,
}: ManuscriptEditorProps) {
  const [hovered, setHovered] = useState<HoveredDiagnostics | null>(null);
  const [extensions] = useState(() => [
    starterKit,
    PlainText,
    ManuscriptUpdate.configure({ onSourceChange }),
    ManuscriptDiagnostics.configure({ results, onHover: setHovered }),
  ]);
  const [initialContent] = useState(() => toManuscriptContent(initialSource));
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
    },
  });

  useImperativeHandle(
    ref,
    () => ({
      selectDiagnostic: (id) => {
        editor?.chain().focus().selectManuscriptDiagnostic(id).run();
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
        />
      )}
    </div>
  );
}
