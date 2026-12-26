import type { ManuscriptDiagnostic, NovelCompositionSettings } from "@sushichan044/kg-core";
import { NovelViewer } from "@sushichan044/kg-viewer";
import type { ManuscriptOutput, NovelViewHandle } from "@sushichan044/kg-viewer";
import type { Ref } from "react";

import type { PageSettings } from "./page-settings";

type PreviewProps = Readonly<{
  /**
   * Null shows a blank page.
   */
  output: ManuscriptOutput | null;
  settings: NovelCompositionSettings;
  page: PageSettings;
  state: "current" | "composing" | "failed";
  activeDiagnosticId: string | null;
  onDiagnosticSelect: (diagnostic: ManuscriptDiagnostic) => void;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  ref?: Ref<NovelViewHandle>;
}>;

export function Preview({
  output,
  settings,
  page,
  state,
  activeDiagnosticId,
  onDiagnosticSelect,
  onRetry,
  onPageChange,
  ref,
}: PreviewProps) {
  return (
    <div className="novel-preview-content">
      <NovelViewer
        ref={ref}
        className={output !== null && state !== "current" ? "novel-preview-stale" : undefined}
        composed={output?.composed ?? null}
        settings={settings}
        typography={output?.typography}
        diagnostics={output?.diagnostics}
        activeDiagnosticId={activeDiagnosticId}
        onDiagnosticSelect={onDiagnosticSelect}
        fit
        showGrid={false}
        showPageNumber={page.showPageNumber}
        startPageNumber={page.startPageNumber}
        startPageSide={page.startPageSide}
        onViewEvent={(event) => {
          onPageChange(event.page);
        }}
      />
      {state === "composing" && <output className="sr-only">組版中…</output>}
      {state === "failed" && (
        <div className="novel-preview-overlay">
          <div className="novel-preview-error">
            <output>プレビューを生成できませんでした。</output>
            <button type="button" onClick={onRetry}>
              再試行
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
