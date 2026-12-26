import type { ManuscriptDiagnostic } from "@sushichan044/kg-core";
import { DiagnosticList } from "@sushichan044/kg-viewer";
import type { ManuscriptOutput } from "@sushichan044/kg-viewer";
import ListChecks from "~icons/lucide/list-checks";
import Close from "~icons/lucide/x";

const noDiagnostics: readonly ManuscriptDiagnostic[] = [];

type LintButtonProps = Readonly<{
  count: number;
  open: boolean;
  onToggle: () => void;
}>;

export function LintButton({ count, open, onToggle }: LintButtonProps) {
  return (
    <button
      type="button"
      aria-label={count > 0 ? `校正 ${count}件` : "校正"}
      aria-expanded={open}
      data-tip="校正"
      onClick={onToggle}
    >
      <ListChecks aria-hidden="true" />
      {count > 0 && <span className="novel-count">{count}</span>}
    </button>
  );
}

type LintPanelProps = Readonly<{
  /**
   * Null until there is something to proofread.
   */
  output: ManuscriptOutput | null;
  activeDiagnosticId: string | null;
  onSelect: (diagnostic: ManuscriptDiagnostic) => void;
  onFix: (diagnostic: ManuscriptDiagnostic) => void;
  onFixAll: () => void;
  onClose: () => void;
}>;

export function LintPanel({
  output,
  activeDiagnosticId,
  onSelect,
  onFix,
  onFixAll,
  onClose,
}: LintPanelProps) {
  const diagnostics = output?.diagnostics ?? noDiagnostics;
  const failed = output !== null && output.proofreadFailure !== null;

  return (
    <aside className="novel-lint-panel" aria-label="校正の指摘">
      <header>
        <h2>指摘</h2>
        <button type="button" aria-label="指摘を閉じる" onClick={onClose}>
          <Close aria-hidden="true" />
        </button>
      </header>
      {failed && <p role="alert">校正を完了できませんでした。</p>}
      {(!failed || diagnostics.length > 0) && (
        <DiagnosticList
          diagnostics={diagnostics}
          activeDiagnosticId={activeDiagnosticId}
          onSelect={onSelect}
          onFix={onFix}
          onFixAll={onFixAll}
          emptyMessage={output === null ? "原稿の表記の誤りがここに並びます" : "指摘はありません"}
        />
      )}
    </aside>
  );
}
