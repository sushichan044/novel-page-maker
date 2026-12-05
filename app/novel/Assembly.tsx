import { NovelCompositionSettings } from "@sushichan044/kg-core";
import { useManuscript } from "@sushichan044/kg-viewer";
import type { ManuscriptState } from "@sushichan044/kg-viewer";
import { startTransition, useEffect, useRef } from "react";

import { withCreditLines } from "./banner";
import type { Draft } from "./draft";

// useManuscript recomposes when the settings object changes, so keep one object per combination.
const settingsCache = new Map<string, NovelCompositionSettings>();
function settingsFor(paper: Draft["paper"], leading: number) {
  const key = `${paper}:${leading}`;
  let settings = settingsCache.get(key);
  if (settings === undefined) {
    settings = NovelCompositionSettings.forPaper(
      paper,
      withCreditLines(NovelCompositionSettings.defaults, leading),
    );
    settingsCache.set(key, settings);
  }
  return settings;
}
const createWorker = () =>
  new Worker(new URL("./assembly.worker.ts", import.meta.url), { type: "module" });

export function Assembly({
  source,
  notation,
  paper,
  leading,
  report,
}: Pick<Draft, "source" | "notation" | "paper"> & {
  leading: number;
  report: (state: ManuscriptState) => void;
}) {
  const { output, pending, failure, retry } = useManuscript({
    source,
    notation,
    settings: settingsFor(paper, leading),
    worker: createWorker,
  });
  const retryRef = useRef(retry);
  useEffect(() => {
    retryRef.current = retry;
  }, [retry]);
  useEffect(() => {
    startTransition(() => {
      report({
        output,
        pending,
        failure,
        retry: () => {
          retryRef.current();
        },
      });
    });
  }, [report, output, pending, failure]);
  return null;
}
