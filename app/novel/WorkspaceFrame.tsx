import type { ReactNode, Ref } from "react";

import "@sushichan044/kg-viewer/styles.css";
import "./workspace.css";

export type WorkspaceMode = "edit" | "preview";

type WorkspaceFrameProps = Readonly<{
  /**
   * The pane shown on narrow screens.
   */
  mode?: WorkspaceMode;
  busy?: boolean;
  tools?: ReactNode;
  writing?: ReactNode;
  writingRef?: Ref<HTMLElement>;
  preview?: ReactNode;
  /**
   * The panel beside the panes, or below them where there is no room.
   */
  lint?: ReactNode;
}>;

/**
 * The toolbar and the two panes. Without contents, it stands in for the page until the draft is
 * read.
 */
export function WorkspaceFrame({
  mode = "edit",
  busy = false,
  tools,
  writing,
  writingRef,
  preview,
  lint,
}: WorkspaceFrameProps) {
  return (
    <main className="novel-workspace" data-mode={mode} aria-busy={busy}>
      <header className="novel-toolbar">
        <h1>小説ページメーカー</h1>
        <div className="novel-tools">{tools}</div>
      </header>
      <div className="novel-panes">
        <section className="novel-writing" aria-label="編集" ref={writingRef}>
          {writing}
        </section>
        <section className="novel-preview" aria-label="縦書きプレビュー">
          {preview}
        </section>
        {lint}
      </div>
    </main>
  );
}
