import { NovelCompositionSettings } from "@sushichan044/kg-core";
import type {
  FontPresetId,
  ManuscriptResult,
  PageFitError,
  PageSpacing,
  TextFrame,
} from "@sushichan044/kg-core";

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
  font: FontPresetId;
  /**
   * `null` for the standard layout of the paper.
   */
  custom: CustomLayout | null;
}>;

type Placed = ManuscriptResult<NovelCompositionSettings, PageFitError>;

function standardSettings(paper: Paper): NovelCompositionSettings {
  return NovelCompositionSettings.forPaper(paper, NovelCompositionSettings.defaults);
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
export function placeCustom(paper: Paper, custom: CustomLayout): Placed {
  return NovelCompositionSettings.forMargins(
    custom.spacing,
    withCustom(standardSettings(paper), custom),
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

export function compositionSettings({ paper, font, custom }: PageLayout): NovelCompositionSettings {
  const placed = custom === null ? null : placeCustom(paper, custom);
  const settings = placed?.ok === true ? placed.value : standardSettings(paper);
  return { ...settings, appearance: { ...settings.appearance, fontPreset: font } };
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

function sameFrame(left: TextFrame, right: TextFrame | undefined): boolean {
  const others = new Map(Object.entries(right ?? {}));
  return Object.entries(left).every(([key, value]) => others.get(key) === value);
}

/**
 * Whether two settings place the text of a manuscript and its banner in the same way.
 */
export function drawsSamePage(
  left: NovelCompositionSettings,
  right: NovelCompositionSettings,
): boolean {
  const { frames = [] } = left;
  const { frames: otherFrames = [] } = right;
  const flowKeys = ["lineLengthEm", "linesPerStage", "stagesPerPage"] as const;
  const pageKeys = ["topMm", "bottomMm", "innerMm", "outerMm", "lineGapMm", "stageGapMm"] as const;
  return (
    left.appearance.paperSize === right.appearance.paperSize &&
    left.appearance.fontPreset === right.appearance.fontPreset &&
    left.appearance.fontSizeQ === right.appearance.fontSizeQ &&
    left.offsets.document.leading === right.offsets.document.leading &&
    frames.length === otherFrames.length &&
    frames.every((frame, index) => sameFrame(frame, otherFrames[index])) &&
    flowKeys.every((key) => left.flow[key] === right.flow[key]) &&
    pageKeys.every((key) => left.page[key] === right.page[key])
  );
}
