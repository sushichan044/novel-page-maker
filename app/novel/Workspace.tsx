import type { ManuscriptDiagnostic } from "@sushichan044/kg-core";
import { DiagnosticList, NovelViewer } from "@sushichan044/kg-viewer";
import type { ManuscriptState } from "@sushichan044/kg-viewer";
import { useEffect, useRef, useState } from "react";
import Eye from "~icons/lucide/eye";
import ListChecks from "~icons/lucide/list-checks";
import Pencil from "~icons/lucide/pencil";
import Settings from "~icons/lucide/settings-2";

import { Assembly } from "./Assembly";
import { applyCredits, creditLines } from "./banner";
import { BannerFields } from "./BannerFields";
import { useDraft } from "./draft";
import type { Draft } from "./draft";
import { ManuscriptEditor } from "./Editor";
import { ExportControls } from "./Export";
import { useScrollRestoration } from "./scroll";

import "@sushichan044/kg-viewer/styles.css";
import "./workspace.css";

const noDiagnostics: readonly ManuscriptDiagnostic[] = [];

export function Workspace() {
  const { draft, setDraft, saveFailed, ready } = useDraft();
  const [source, setSource] = useState(draft.source);
  const [assembly, setAssembly] = useState<ManuscriptState | null>(null);
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [showLint, setShowLint] = useState(false);
  const [selection, setSelection] = useState<{ diagnostic: ManuscriptDiagnostic } | null>(null);
  const preview = useRef<HTMLElement>(null);
  const writing = useRef<HTMLElement>(null);
  const [page, setPage] = useState(0);
  const [composing, setComposing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const showSource = draft.source.trim().length > 0;
  const leading = creditLines(draft);
  const output = assembly?.output ?? null;
  const current =
    !composing &&
    showSource &&
    source === draft.source &&
    output?.composed.parsed.source === source &&
    output.composed.settings.appearance.paperSize === draft.paper &&
    output.composed.settings.offsets.document.leading === leading &&
    assembly?.pending === false &&
    assembly.failure === null;
  const diagnostics = current ? output.diagnostics : noDiagnostics;
  useScrollRestoration(writing, ready);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSource(draft.source);
    }, 250);
    return () => {
      clearTimeout(timer);
    };
  }, [draft.source]);

  const { title, author } = draft;
  useEffect(() => {
    if (!showSource || output === null) return;
    const pageElement = preview.current?.querySelector<HTMLElement>(
      '.kgv-page[data-page-index="0"]',
    );
    return pageElement
      ? applyCredits(pageElement, { title, author }, output.typography.fontPreset)
      : undefined;
  }, [author, output, showSource, title]);

  function selectDiagnostic(diagnostic: ManuscriptDiagnostic) {
    setMode("edit");
    setSelection({ diagnostic });
  }

  function updateSettings(next: Pick<Draft, "paper" | "notation">) {
    if (next.notation !== draft.notation) setAssembly(null);
    setPage(0);
    setDraft({ ...draft, ...next });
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
          <button
            aria-label="校正"
            aria-pressed={showLint}
            data-tip="校正"
            type="button"
            onClick={() => {
              setShowLint(!showLint);
              setMode("edit");
            }}
          >
            <ListChecks aria-hidden="true" />
            {diagnostics.length > 0 && <span className="novel-count">{diagnostics.length}</span>}
          </button>
          <details className="novel-settings">
            <summary aria-label="原稿設定" data-tip="原稿設定">
              <Settings aria-hidden="true" />
            </summary>
            <div className="novel-settings-panel">
              <label>
                記法
                <select
                  value={draft.notation}
                  disabled={!ready || exporting}
                  onChange={(event) => {
                    const notation = event.currentTarget.value === "pixiv" ? "pixiv" : "kakuyomu";
                    updateSettings({ notation, paper: draft.paper });
                  }}
                >
                  <option value="kakuyomu">カクヨム</option>
                  <option value="pixiv">pixiv</option>
                </select>
              </label>
              <label>
                判型
                <select
                  value={draft.paper}
                  disabled={!ready || exporting}
                  onChange={(event) => {
                    const paper = event.currentTarget.value === "a6" ? "a6" : "a5";
                    updateSettings({ notation: draft.notation, paper });
                  }}
                >
                  <option value="a5">A5</option>
                  <option value="a6">A6</option>
                </select>
              </label>
              <BannerFields
                banner={draft}
                disabled={!ready || exporting}
                onChange={(patch) => {
                  setDraft((previous) => ({ ...previous, ...patch }));
                }}
              />
            </div>
          </details>
          <ExportControls
            banner={draft}
            output={output}
            page={Math.min(page, Math.max(0, (output?.composed.layout.pages.length ?? 0) - 1))}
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
              onSourceChange={(text) => {
                setDraft((previous) => ({ ...previous, source: text }));
              }}
              diagnostics={diagnostics}
              selection={selection}
              onComposingChange={setComposing}
            />
          ) : (
            <div aria-hidden="true" />
          )}
          {saveFailed && <output>原稿を端末に保存できませんでした。</output>}
          {showLint && (
            <aside className="novel-lint" aria-label="校正の指摘">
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
        </section>
        <section className="novel-preview" aria-label="縦書きプレビュー" ref={preview}>
          {showSource && output !== null && (
            <NovelViewer
              className={current ? undefined : "novel-preview-stale"}
              composed={output.composed}
              typography={output.typography}
              diagnostics={diagnostics}
              fit
              showGrid={false}
              onViewEvent={(event) => {
                setPage(event.page);
              }}
            />
          )}
          {(!showSource || output === null) && (
            <div className="novel-empty-viewport" aria-hidden="true">
              <div className="novel-empty-page" data-paper={draft.paper} />
            </div>
          )}
          {showSource &&
            !current &&
            (assembly?.failure ? (
              <div className="novel-preview-overlay">
                <div className="novel-preview-error">
                  <output>プレビューを生成できませんでした。</output>
                  <button type="button" onClick={assembly.retry}>
                    再試行
                  </button>
                </div>
              </div>
            ) : (
              <output className="sr-only">組版中…</output>
            ))}
        </section>
      </div>
      {(showSource || exporting) && (
        <Assembly
          key={draft.notation}
          source={source}
          notation={draft.notation}
          paper={draft.paper}
          leading={leading}
          report={setAssembly}
        />
      )}
    </main>
  );
}
