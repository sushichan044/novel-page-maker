import type { ManuscriptDiagnostic } from "@sushichan044/kg-core";
import { recommended } from "@sushichan044/kg-core/lint";
import { useManuscript } from "@sushichan044/kg-viewer";
import type { NovelViewHandle } from "@sushichan044/kg-viewer";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { withBanner } from "../novel/banner";
import { compositionSettings, drawsSamePage } from "../novel/composition-settings";
import { restoreDraft, useDraft } from "../novel/draft";
import type { Draft } from "../novel/draft";
import { ManuscriptEditor } from "../novel/Editor";
import type { ManuscriptEditorHandle } from "../novel/Editor";
import { ExportDialog } from "../novel/ExportDialog";
import { LintButton, LintPanel } from "../novel/LintPanel";
import { ModeSwitch } from "../novel/ModeSwitch";
import { Preview } from "../novel/Preview";
import { keepScrollPosition } from "../novel/scroll";
import { SettingsMenu } from "../novel/SettingsMenu";
import type { ManuscriptSettings } from "../novel/SettingsMenu";
import { WorkspaceFrame } from "../novel/WorkspaceFrame";
import type { WorkspaceMode } from "../novel/WorkspaceFrame";
import type { Route } from "./+types/_index";

const createWorker = () =>
  new Worker(new URL("../novel/assembly.worker.ts", import.meta.url), { type: "module" });

// The draft is saved in the browser, so the server can render only the frame.
export const clientLoader = () => restoreDraft();

export function HydrateFallback() {
  return <WorkspaceFrame busy />;
}

export default function Home({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const { draft, setDraft, saveFailed } = useDraft(loaderData);
  const [mode, setMode] = useState<WorkspaceMode>("edit");
  const [page, setPage] = useState(0);
  const [lintOpen, setLintOpen] = useState(false);
  const [activeDiagnosticId, setActiveDiagnosticId] = useState<string | null>(null);
  const editor = useRef<ManuscriptEditorHandle>(null);
  const viewer = useRef<NovelViewHandle>(null);

  const settings = withBanner(compositionSettings(draft), draft);
  const { output, pending, failure, retry, results } = useManuscript({
    source: draft.source,
    notation: draft.notation,
    settings,
    proofreading: { rules: { ...recommended.rules, ...draft.rules } },
    worker: createWorker,
  });

  const empty = draft.source.trim() === "";
  const upToDate =
    output?.composed.parsed.source === draft.source &&
    drawsSamePage(output.composed.settings, settings) &&
    !pending &&
    failure === null;
  const current = !empty && upToDate ? output : null;

  // The editor cannot take focus while the preview hides it on narrow screens.
  function showEditor() {
    flushSync(() => {
      setMode("edit");
    });
  }

  function selectDiagnostic(diagnostic: ManuscriptDiagnostic) {
    showEditor();
    setActiveDiagnosticId(diagnostic.id);
    editor.current?.selectDiagnostic(diagnostic.id);
  }

  function patchDraft(patch: Partial<Omit<Draft, "source">>) {
    setDraft((previous) => ({ ...previous, ...patch }));
  }

  function updateSettings(next: ManuscriptSettings) {
    setPage(0);
    editor.current?.setNotation(next.notation);
    patchDraft(next);
  }

  return (
    <WorkspaceFrame
      mode={mode}
      tools={
        <>
          <ModeSwitch mode={mode} onChange={setMode} />
          <LintButton
            count={empty ? 0 : (output?.diagnostics.length ?? 0)}
            open={lintOpen}
            onToggle={() => {
              setLintOpen((open) => !open);
            }}
          />
          <SettingsMenu
            settings={draft}
            banner={draft}
            bannerOverflows={
              output?.composed.layout.frames.some(({ overflows }) => overflows) === true
            }
            page={draft}
            rules={draft.rules}
            onRulesChange={(rules) => {
              patchDraft({ rules });
            }}
            onSettingsChange={updateSettings}
            onBannerChange={patchDraft}
            onPageChange={patchDraft}
          />
          <ExportDialog
            banner={draft}
            settings={draft}
            onSettingsChange={patchDraft}
            output={current}
            page={page}
          />
        </>
      }
      writingRef={keepScrollPosition}
      writing={
        <>
          <ManuscriptEditor
            initialSource={draft.source}
            initialNotation={draft.notation}
            onSourceChange={(text) => {
              setDraft((previous) => ({ ...previous, source: text }));
            }}
            onCaretChange={(caret) => {
              viewer.current?.scrollToSource(caret);
            }}
            results={results}
            ref={editor}
          />
          {saveFailed && <output>原稿を端末に保存できませんでした。</output>}
        </>
      }
      preview={
        <Preview
          output={empty ? null : output}
          settings={settings}
          page={draft}
          state={empty || upToDate ? "current" : failure === null ? "composing" : "failed"}
          onRetry={retry}
          activeDiagnosticId={activeDiagnosticId}
          onDiagnosticSelect={selectDiagnostic}
          onPageChange={setPage}
          ref={viewer}
        />
      }
      lint={
        lintOpen && (
          <LintPanel
            output={empty ? null : output}
            activeDiagnosticId={activeDiagnosticId}
            onSelect={selectDiagnostic}
            onFix={({ id }) => {
              showEditor();
              editor.current?.fixDiagnostic(id);
            }}
            onFixAll={() => {
              showEditor();
              editor.current?.fixAllDiagnostics();
            }}
            onClose={() => {
              setLintOpen(false);
            }}
          />
        )
      }
    />
  );
}
