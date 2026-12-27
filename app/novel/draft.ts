import { FontPresetId, NovelCompositionSettings } from "@sushichan044/kg-core";
import { restoreRules } from "@sushichan044/kg-core/lint";
import type { BuiltInRuleEntries } from "@sushichan044/kg-core/lint";
import type { ManuscriptNotation } from "@sushichan044/kg-viewer";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import type { Banner } from "./banner";
import { placeCustom } from "./composition-settings";
import type { PageLayout, Paper } from "./composition-settings";
import { bleeds, defaultExportSettings, exportFormats } from "./export-settings";
import type { ExportSettings } from "./export-settings";
import { defaultPageSettings, isStartPageNumber } from "./page-settings";
import type { PageSettings } from "./page-settings";

export type Draft = {
  source: string;
  notation: ManuscriptNotation;
  /**
   * The proofreading rules changed from the recommended ones.
   */
  rules: BuiltInRuleEntries;
} & PageLayout &
  Banner &
  PageSettings &
  ExportSettings;

// The source can grow large, so it lives under its own key as plain text. Settings are small and
// are rewritten far more cheaply when they change on their own.
const sourceKey = "novel-page-maker:source:v1";
const settingsKey = "novel-page-maker:settings:v1";
const legacyKey = "novel-page-maker:draft:v1";

type Settings = Omit<Draft, "source">;

const blankSettings: Settings = {
  notation: "pixiv",
  paper: "a6",
  font: NovelCompositionSettings.defaults.appearance.fontPreset,
  rules: {},
  custom: null,
  title: "",
  author: "",
  ...defaultPageSettings,
  ...defaultExportSettings,
};
const blank: Draft = { ...blankSettings, source: "" };

const settingsOf = ({ source: _source, ...settings }: Draft): Settings => settings;

function numbersIn<Key extends string>(
  value: unknown,
  keys: readonly Key[],
): Readonly<Record<Key, number>> | null {
  if (typeof value !== "object" || value === null) return null;
  const found: Record<string, unknown> = { ...value };
  const entries = keys.map((key) => [key, found[key]] as const);
  return entries.every((entry): entry is readonly [Key, number] => typeof entry[1] === "number")
    ? (Object.fromEntries(entries) as Record<Key, number>)
    : null;
}

function parseCustom(value: unknown, paper: Paper): PageLayout["custom"] {
  if (typeof value !== "object" || value === null || !("spacing" in value)) return null;
  const flow = numbersIn("flow" in value ? value.flow : null, [
    "lineLengthEm",
    "linesPerStage",
    "stagesPerPage",
  ]);
  const size = numbersIn(value, ["fontSizeQ"]);
  const margins = numbersIn(value.spacing, ["topMm", "bottomMm", "innerMm", "outerMm"]);
  if (flow === null || size === null || margins === null) return null;
  const linePitchQ = numbersIn(value.spacing, ["linePitchQ"])?.linePitchQ ?? null;
  const stageGapMm = numbersIn(value.spacing, ["stageGapMm"])?.stageGapMm ?? null;
  const custom = { flow, ...size, spacing: { ...margins, linePitchQ, stageGapMm } };
  return placeCustom(paper, custom).ok ? custom : null;
}

function parseSettings(value: unknown): Settings {
  if (typeof value !== "object" || value === null) return blankSettings;
  const paper =
    "paper" in value && (value.paper === "a5" || value.paper === "a6")
      ? value.paper
      : blankSettings.paper;
  return {
    notation:
      "notation" in value && (value.notation === "kakuyomu" || value.notation === "pixiv")
        ? value.notation
        : blankSettings.notation,
    paper,
    font: "font" in value && FontPresetId.is(value.font) ? value.font : blankSettings.font,
    rules: restoreRules("rules" in value ? value.rules : null),
    custom: parseCustom("custom" in value ? value.custom : null, paper),
    title: "title" in value && typeof value.title === "string" ? value.title : "",
    author: "author" in value && typeof value.author === "string" ? value.author : "",
    showPageNumber:
      "showPageNumber" in value && typeof value.showPageNumber === "boolean"
        ? value.showPageNumber
        : blankSettings.showPageNumber,
    startPageNumber:
      "startPageNumber" in value && isStartPageNumber(value.startPageNumber)
        ? value.startPageNumber
        : blankSettings.startPageNumber,
    startPageSide:
      "startPageSide" in value &&
      (value.startPageSide === "left" || value.startPageSide === "right")
        ? value.startPageSide
        : blankSettings.startPageSide,
    bleedMm:
      ("bleedMm" in value ? bleeds.find((bleed) => bleed === value.bleedMm) : undefined) ??
      blankSettings.bleedMm,
    format:
      ("format" in value ? exportFormats.find((format) => format === value.format) : undefined) ??
      blankSettings.format,
  };
}

/**
 * Read the saved draft. Works only in the browser.
 */
export function restoreDraft(): Draft {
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

export function useDraft(initial: Draft) {
  const [draft, setDraft] = useState(initial);
  const [saveFailed, setSaveFailed] = useState(false);
  const saved = useRef<{ source?: string; settings?: string }>({});
  const saveDraft = useEffectEvent(() => {
    if (draft === initial) return;
    try {
      const settings = JSON.stringify(settingsOf(draft));
      if (settings !== saved.current.settings) {
        localStorage.setItem(settingsKey, settings);
        saved.current.settings = settings;
      }
      if (draft.source !== saved.current.source) {
        localStorage.setItem(sourceKey, draft.source);
        saved.current.source = draft.source;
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
  }, [draft]);

  useEffect(() => {
    const save = () => {
      saveDraft();
    };
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
    };
  }, []);

  useEffect(() => {
    // The draft is saved on its own, so keep the browser from saving the page.
    const keepPageUnsaved = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "s" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", keepPageUnsaved);
    return () => {
      window.removeEventListener("keydown", keepPageUnsaved);
    };
  }, []);

  return { draft, setDraft, saveFailed };
}
