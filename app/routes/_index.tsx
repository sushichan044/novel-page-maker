import type { ManuscriptDiagnostic } from "@sushichan044/kg-core";
import { useManuscript } from "@sushichan044/kg-viewer";
import type { NovelViewHandle } from "@sushichan044/kg-viewer";
import { useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";

import { creditLines } from "../novel/banner";
import { compositionSettings } from "../novel/composition-settings";
import { restoreDraft, useDraft } from "../novel/draft";
import { ManuscriptEditor } from "../novel/Editor";
import type { ManuscriptEditorHandle } from "../novel/Editor";
import { ExportControls } from "../novel/Export";
import { LintMenu } from "../novel/LintMenu";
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
  const [exporting, startExport] = useTransition();
  const editor = useRef<ManuscriptEditorHandle>(null);
  const viewer = useRef<NovelViewHandle>(null);

  const settings = compositionSettings(draft.paper, creditLines(draft));
  const { output, pending, failure, retry, results } = useManuscript({
    source: draft.source,
    notation: draft.notation,
    settings,
    worker: createWorker,
  });

  const empty = draft.source.trim() === "";
  const upToDate =
    output?.composed.parsed.source === draft.source &&
    output.composed.settings.appearance.paperSize === settings.appearance.paperSize &&
    output.composed.settings.offsets.document.leading === settings.offsets.document.leading &&
    !pending &&
    failure === null;
  const current = !empty && upToDate ? output : null;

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
    <WorkspaceFrame
      mode={mode}
      tools={
        <>
          <ModeSwitch mode={mode} onChange={setMode} />
          <LintMenu output={current} onSelect={selectDiagnostic} />
          <SettingsMenu
            settings={draft}
            banner={draft}
            image={draft}
            disabled={exporting}
            onSettingsChange={updateSettings}
            onBannerChange={(patch) => {
              setDraft((previous) => ({ ...previous, ...patch }));
            }}
            onImageChange={(patch) => {
              setDraft((previous) => ({ ...previous, ...patch }));
            }}
          />
          <ExportControls
            banner={draft}
            image={draft}
            output={current}
            page={page}
            busy={exporting}
            startExport={startExport}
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
          banner={draft}
          image={draft}
          state={empty || upToDate ? "current" : failure === null ? "composing" : "failed"}
          onRetry={retry}
          onPageChange={setPage}
          ref={viewer}
        />
      }
    />
  );
}
