import type { ManuscriptDiagnostic } from "@sushichan044/kg-core";
import { DiagnosticList } from "@sushichan044/kg-viewer";
import type { ManuscriptOutput } from "@sushichan044/kg-viewer";
import { useState } from "react";
import ListChecks from "~icons/lucide/list-checks";

const noDiagnostics: readonly ManuscriptDiagnostic[] = [];

type LintMenuProps = Readonly<{
  /**
   * Null while the result does not match the draft.
   */
  output: ManuscriptOutput | null;
  onSelect: (diagnostic: ManuscriptDiagnostic) => void;
}>;

export function LintMenu({ output, onSelect }: LintMenuProps) {
  const [open, setOpen] = useState(false);
  const diagnostics = output?.diagnostics ?? noDiagnostics;

  return (
    <div className="novel-lint-menu">
      <button
        aria-label="校正"
        aria-expanded={open}
        data-tip="校正"
        type="button"
        onClick={() => {
          setOpen(!open);
        }}
      >
        <ListChecks aria-hidden="true" />
        {diagnostics.length > 0 && <span className="novel-count">{diagnostics.length}</span>}
      </button>
      {open && (
        <aside className="novel-lint-panel" aria-label="校正の指摘">
          {output !== null && output.proofreadFailure !== null && (
            <output>校正を完了できませんでした。</output>
          )}
          <DiagnosticList
            diagnostics={diagnostics}
            onSelect={onSelect}
            emptyMessage={output === null ? "校正結果はまだありません" : "指摘はありません"}
          />
        </aside>
      )}
    </div>
  );
}
