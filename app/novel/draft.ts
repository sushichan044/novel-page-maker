import type { ManuscriptNotation } from "@sushichan044/kg-viewer";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import type { SetStateAction } from "react";

import type { Banner } from "./banner";

export type Paper = "a5" | "a6";
export type Draft = { source: string; notation: ManuscriptNotation; paper: Paper } & Banner;

// The source can grow large, so it lives under its own key as plain text. Settings are small and
// are rewritten far more cheaply when they change on their own.
const sourceKey = "novel-page-maker:source:v1";
const settingsKey = "novel-page-maker:settings:v1";
const legacyKey = "novel-page-maker:draft:v1";

type Settings = Omit<Draft, "source">;

const blankSettings: Settings = { notation: "pixiv", paper: "a6", title: "", author: "" };
const blank: Draft = { ...blankSettings, source: "" };

const settingsOf = ({ source: _source, ...settings }: Draft): Settings => settings;

function parseSettings(value: unknown): Settings {
  if (typeof value !== "object" || value === null) return blankSettings;
  return {
    notation:
      "notation" in value && (value.notation === "kakuyomu" || value.notation === "pixiv")
        ? value.notation
        : blankSettings.notation,
    paper:
      "paper" in value && (value.paper === "a5" || value.paper === "a6")
        ? value.paper
        : blankSettings.paper,
    title: "title" in value && typeof value.title === "string" ? value.title : "",
    author: "author" in value && typeof value.author === "string" ? value.author : "",
  };
}

function restore(): Draft {
  try {
    const source = localStorage.getItem(sourceKey);
    const settings = localStorage.getItem(settingsKey);
    if (source !== null || settings !== null) {
      return {
        ...parseSettings(settings === null ? null : JSON.parse(settings)),
        source: source ?? "",
      };
    }
    // Drafts saved before the keys were split.
    const legacy = localStorage.getItem(legacyKey);
    if (legacy === null) return blank;
    const value: unknown = JSON.parse(legacy);
    if (typeof value !== "object" || value === null) return blank;
    return {
      ...parseSettings(value),
      source: "source" in value && typeof value.source === "string" ? value.source : "",
    };
  } catch {
    return blank;
  }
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
  const saved = useRef<{ source?: string; settings?: string }>({});
  const saveDraft = useEffectEvent(() => {
    if (edited === null) return;
    try {
      const settings = JSON.stringify(settingsOf(edited));
      if (settings !== saved.current.settings) {
        localStorage.setItem(settingsKey, settings);
        saved.current.settings = settings;
      }
      if (edited.source !== saved.current.source) {
        localStorage.setItem(sourceKey, edited.source);
        saved.current.source = edited.source;
      }
      localStorage.removeItem(legacyKey);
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
