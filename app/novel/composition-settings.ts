import { NovelCompositionSettings } from "@sushichan044/kg-core";
import type { ManuscriptResult, PageFitError, PageSpacing } from "@sushichan044/kg-core";

import { withCreditLines } from "./banner";

export type Paper = "a5" | "a6";

/**
 * The layout chosen by the user. Every value is kept as it is: changing the margins never changes
 * the characters per line or the lines.
 */
export type CustomLayout = Readonly<{
  flow: NovelCompositionSettings["flow"];
  fontSizeQ: number;
  /**
   * Margins from the finished edge. A line pitch or a stage gap that is `null` fills the area
   * inside them.
   */
  spacing: Required<PageSpacing>;
}>;

export type PageLayout = Readonly<{
  paper: Paper;
  /**
   * `null` for the standard layout of the paper.
   */
  custom: CustomLayout | null;
}>;

type Placed = ManuscriptResult<NovelCompositionSettings, PageFitError>;

function standardSettings(paper: Paper, leading = 0): NovelCompositionSettings {
  return NovelCompositionSettings.forPaper(
    paper,
    withCreditLines(NovelCompositionSettings.defaults, leading),
  );
}

function withCustom(
  settings: NovelCompositionSettings,
  { flow, fontSizeQ }: CustomLayout,
): NovelCompositionSettings {
  return { ...settings, flow, appearance: { ...settings.appearance, fontSizeQ } };
}

/**
 * Place a custom layout on the paper, or tell how much room it lacks.
 */
export function placeCustom(paper: Paper, custom: CustomLayout, leading = 0): Placed {
  return NovelCompositionSettings.forMargins(
    custom.spacing,
    withCustom(standardSettings(paper, leading), custom),
  );
}

/**
 * Change the characters per line and the lines to as many as the margins hold.
 */
export function fillCustom(paper: Paper, custom: CustomLayout): CustomLayout | null {
  const filled = NovelCompositionSettings.fillMargins(
    custom.spacing,
    withCustom(standardSettings(paper), custom),
  );
  return filled.ok ? { ...custom, flow: filled.value.flow } : null;
}

export function compositionSettings(
  { paper, custom }: PageLayout,
  leading: number,
): NovelCompositionSettings {
  const placed = custom === null ? null : placeCustom(paper, custom, leading);
  return placed?.ok === true ? placed.value : standardSettings(paper, leading);
}

/**
 * Distance from the center of one line to the next.
 */
export function linePitchQ({ appearance, page }: NovelCompositionSettings): number {
  return appearance.fontSizeQ + page.lineGapMm * 4;
}

/**
 * The paper's standard layout, as the starting point for a custom one.
 */
export function standardCustom(paper: Paper): CustomLayout {
  const { flow, appearance, page } = standardSettings(paper);
  const { topMm, bottomMm, innerMm, outerMm } = page;
  return {
    flow,
    fontSizeQ: appearance.fontSizeQ,
    spacing: { topMm, bottomMm, innerMm, outerMm, linePitchQ: null, stageGapMm: null },
  };
}

/**
 * Whether two settings place the text of a manuscript in the same way.
 */
export function drawsSamePage(
  left: NovelCompositionSettings,
  right: NovelCompositionSettings,
): boolean {
  const flowKeys = ["lineLengthEm", "linesPerStage", "stagesPerPage"] as const;
  const pageKeys = ["topMm", "bottomMm", "innerMm", "outerMm", "lineGapMm", "stageGapMm"] as const;
  return (
    left.appearance.paperSize === right.appearance.paperSize &&
    left.appearance.fontSizeQ === right.appearance.fontSizeQ &&
    left.offsets.document.leading === right.offsets.document.leading &&
    flowKeys.every((key) => left.flow[key] === right.flow[key]) &&
    pageKeys.every((key) => left.page[key] === right.page[key])
  );
}
