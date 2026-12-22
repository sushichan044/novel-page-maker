import type { ManuscriptDiagnostic } from "@sushichan044/kg-core";
import { DiagnosticList, NovelViewer, useManuscript } from "@sushichan044/kg-viewer";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Eye from "~icons/lucide/eye";
import ListChecks from "~icons/lucide/list-checks";
import Pencil from "~icons/lucide/pencil";

import { applyCredits, creditLines } from "./banner";
import { compositionSettings } from "./composition-settings";
import { useDraft } from "./draft";
import { ManuscriptEditor } from "./Editor";
import type { ManuscriptEditorHandle } from "./Editor";
import { ExportControls } from "./Export";
import { useScrollRestoration } from "./scroll";
import { SettingsMenu } from "./SettingsMenu";
import type { ManuscriptSettings } from "./SettingsMenu";

import "@sushichan044/kg-viewer/styles.css";
import "./workspace.css";

const noDiagnostics: readonly ManuscriptDiagnostic[] = [];

const createWorker = () =>
  new Worker(new URL("./assembly.worker.ts", import.meta.url), { type: "module" });

export function Workspace() {
  const { draft, setDraft, saveFailed, ready } = useDraft();
  // Null until the restored draft settles, so that it is composed without waiting for the debounce.
  const [settledSource, setSettledSource] = useState<string | null>(null);
  const source = settledSource ?? draft.source;
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [showLint, setShowLint] = useState(false);
  const preview = useRef<HTMLElement>(null);
  const writing = useRef<HTMLElement>(null);
  const editor = useRef<ManuscriptEditorHandle>(null);
  const [page, setPage] = useState(0);
  const [exporting, setExporting] = useState(false);
  const showSource = draft.source.trim().length > 0;
  const leading = creditLines(draft);
  const settings = compositionSettings(draft.paper, leading);
  const { output, pending, failure, retry, results } = useManuscript({
    source,
    notation: draft.notation,
    settings,
    worker: createWorker,
  });
  const current =
    showSource &&
    source === draft.source &&
    output?.composed.parsed.source === source &&
    output.composed.settings.appearance.paperSize === draft.paper &&
    output.composed.settings.offsets.document.leading === leading &&
    !pending &&
    failure === null;
  // The draft is restored after hydration, so the first result can be of the empty manuscript on
  // the default paper. Showing it would draw the credits on a page of the wrong size.
  const shown = showSource && output?.composed.parsed.source !== "" ? output : null;
  const diagnostics = current ? output.diagnostics : noDiagnostics;
  const lastPage = Math.max(0, (output?.composed.layout.pages.length ?? 0) - 1);
  useScrollRestoration(writing, ready);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      setSettledSource(draft.source);
    }, 250);
    return () => {
      clearTimeout(timer);
    };
  }, [draft.source, ready]);

  const { title, author } = draft;
  useEffect(() => {
    if (shown === null) return;
    const pageElement = preview.current?.querySelector<HTMLElement>(
      '.kgv-page[data-page-index="0"]',
    );
    return pageElement
      ? applyCredits(pageElement, { title, author }, shown.typography.fontPreset)
      : undefined;
  }, [author, shown, title]);

  function selectDiagnostic(diagnostic: ManuscriptDiagnostic) {
    // The editor cannot take focus while the preview hides it on narrow screens.
    flushSync(() => {
      setMode("edit");
    });
    editor.current?.selectDiagnostic(diagnostic.id);
  }

  function updateSettings(next: ManuscriptSettings) {
    setPage(0);
    editor.current?.setNotation(next.notation);
    setDraft((previous) => ({ ...previous, ...next }));
  }

  return (
    <main className="novel-workspace" data-mode={mode}>
      <header className="novel-toolbar">
        <h1>小説ページメーカー</h1>
        <div className="novel-tools">
          <fieldset className="novel-mobile-tools" aria-label="表示切り替え">
            <button
              aria-label="編集"
              aria-pressed={mode === "edit"}
              data-tip="編集"
              type="button"
              onClick={() => {
                setMode("edit");
              }}
            >
              <Pencil aria-hidden="true" />
            </button>
            <button
              aria-label="プレビュー"
              aria-pressed={mode === "preview"}
              data-tip="プレビュー"
              type="button"
              onClick={() => {
                setMode("preview");
              }}
            >
              <Eye aria-hidden="true" />
            </button>
          </fieldset>
          <div className="novel-lint-menu">
            <button
              aria-label="校正"
              aria-expanded={showLint}
              data-tip="校正"
              type="button"
              onClick={() => {
                setShowLint(!showLint);
              }}
            >
              <ListChecks aria-hidden="true" />
              {diagnostics.length > 0 && <span className="novel-count">{diagnostics.length}</span>}
            </button>
            {showLint && (
              <aside className="novel-lint-panel" aria-label="校正の指摘">
                {current && output.proofreadFailure !== null && (
                  <output>校正を完了できませんでした。</output>
                )}
                <DiagnosticList
                  diagnostics={diagnostics}
                  onSelect={selectDiagnostic}
                  emptyMessage={current ? "指摘はありません" : "校正結果はまだありません"}
                />
              </aside>
            )}
          </div>
          <SettingsMenu
            settings={draft}
            banner={draft}
            disabled={!ready || exporting}
            onSettingsChange={updateSettings}
            onBannerChange={(patch) => {
              setDraft((previous) => ({ ...previous, ...patch }));
            }}
          />
          <ExportControls
            banner={draft}
            output={output}
            page={Math.min(page, lastPage)}
            disabled={!current}
            onBusyChange={setExporting}
          />
        </div>
      </header>
      <div className="novel-panes">
        <section className="novel-writing" aria-label="編集" ref={writing}>
          {ready ? (
            <ManuscriptEditor
              initialSource={draft.source}
              initialNotation={draft.notation}
              onSourceChange={(text) => {
                setDraft((previous) => ({ ...previous, source: text }));
              }}
              results={results}
              ref={editor}
            />
          ) : (
            <div aria-hidden="true" />
          )}
          {saveFailed && <output>原稿を端末に保存できませんでした。</output>}
        </section>
        <section className="novel-preview" aria-label="縦書きプレビュー" ref={preview}>
          {/* The paper and the zoom are unknown until the draft is restored. */}
          {ready && (
            <NovelViewer
              className={current || shown === null ? undefined : "novel-preview-stale"}
              composed={shown?.composed ?? null}
              settings={settings}
              typography={shown?.typography}
              diagnostics={diagnostics}
              fit
              showGrid={false}
              onViewEvent={(event) => {
                setPage(event.page);
              }}
            />
          )}
          {showSource &&
            !current &&
            (failure ? (
              <div className="novel-preview-overlay">
                <div className="novel-preview-error">
                  <output>プレビューを生成できませんでした。</output>
                  <button type="button" onClick={retry}>
                    再試行
                  </button>
                </div>
              </div>
            ) : (
              <output className="sr-only">組版中…</output>
            ))}
        </section>
      </div>
    </main>
  );
}
