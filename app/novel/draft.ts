import type { ManuscriptNotation } from "@sushichan044/kg-viewer";
import { useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";
import type { SetStateAction } from "react";

import type { Banner } from "./banner";

export type Paper = "a5" | "a6";
export type Draft = { source: string; notation: ManuscriptNotation; paper: Paper } & Banner;

const storageKey = "novel-page-maker:draft:v1";
const blank: Draft = {
  source: "",
  notation: "pixiv",
  paper: "a6",
  title: "",
  author: "",
};
function restore(): Draft {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === null) return blank;
    const value: unknown = JSON.parse(raw);
    if (
      typeof value === "object" &&
      value !== null &&
      "source" in value &&
      typeof value.source === "string" &&
      "notation" in value &&
      (value.notation === "kakuyomu" || value.notation === "pixiv") &&
      "paper" in value &&
      (value.paper === "a5" || value.paper === "a6")
    )
      return {
        source: value.source,
        notation: value.notation,
        paper: value.paper,
        title: "title" in value && typeof value.title === "string" ? value.title : "",
        author: "author" in value && typeof value.author === "string" ? value.author : "",
      };
  } catch {
    return blank;
  }
  return blank;
}

// Read once per workspace. Edits are owned by React until the draft is saved.
const subscribeToInitialDraft = () => () => {};
const serverDraft = () => null;

export function useDraft() {
  const [readBrowserDraft] = useState(() => {
    let initial: Draft | undefined;
    return () => (initial ??= restore());
  });
  const initial = useSyncExternalStore(subscribeToInitialDraft, readBrowserDraft, serverDraft);
  const [edited, setEdited] = useState<Draft | null>(null);
  const draft = edited ?? initial ?? blank;
  const ready = initial !== null;
  const setDraft = (next: SetStateAction<Draft>) => {
    if (initial === null) return;
    setEdited((previous) => (typeof next === "function" ? next(previous ?? initial) : next));
  };
  const [saveFailed, setSaveFailed] = useState(false);
  const saveDraft = useEffectEvent(() => {
    if (edited === null) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(edited));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      saveDraft();
    }, 300);
    return () => {
      clearTimeout(timer);
    };
  }, [edited]);

  useEffect(() => {
    const save = () => {
      saveDraft();
    };
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
    };
  }, []);

  return { draft, setDraft, saveFailed, ready };
}
