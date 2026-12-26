import type { ManuscriptDiagnostic } from "@sushichan044/kg-core";
import { DiagnosticList } from "@sushichan044/kg-viewer";
import type { ManuscriptOutput } from "@sushichan044/kg-viewer";
import { useState } from "react";
import ListChecks from "~icons/lucide/list-checks";

const noDiagnostics: readonly ManuscriptDiagnostic[] = [];

type LintMenuProps = Readonly<{
  /**
   * Null until there is something to proofread.
   */
  output: ManuscriptOutput | null;
  onSelect: (diagnostic: ManuscriptDiagnostic) => void;
}>;

export function LintMenu({ output, onSelect }: LintMenuProps) {
  // A long list is costly to update on every edit, so it is rendered only while it is shown.
  const [open, setOpen] = useState(false);
  const diagnostics = output?.diagnostics ?? noDiagnostics;
  const failed = output !== null && output.proofreadFailure !== null;

  return (
    <details
      className="novel-menu"
      name="novel-menu"
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
      }}
    >
      <summary aria-label="校正" data-tip="校正">
        <ListChecks aria-hidden="true" />
        {diagnostics.length > 0 && <span className="novel-count">{diagnostics.length}</span>}
      </summary>
      {open && (
        <aside className="novel-menu-panel novel-lint-panel" aria-label="校正の指摘">
          {failed && <p role="alert">校正を完了できませんでした。</p>}
          {(!failed || diagnostics.length > 0) && (
            <DiagnosticList
              diagnostics={diagnostics}
              onSelect={onSelect}
              emptyMessage={
                output === null ? "原稿の表記の誤りがここに並びます" : "指摘はありません"
              }
            />
          )}
        </aside>
      )}
    </details>
  );
}
