import { NovelCompositionSettings } from "@sushichan044/kg-core";
import type { PageMargins } from "@sushichan044/kg-core";

import { withCreditLines } from "./banner";

export type Paper = "a5" | "a6";
export type PageLayout = Readonly<{
  paper: Paper;
  /**
   * Margins from the finished edge, or `null` for the standard layout of the paper. The characters
   * per line and the lines are chosen to fill the area inside them.
   */
  margins: PageMargins | null;
}>;

export function compositionSettings(
  { paper, margins }: PageLayout,
  leading: number,
): NovelCompositionSettings {
  const standard = NovelCompositionSettings.forPaper(
    paper,
    withCreditLines(NovelCompositionSettings.defaults, leading),
  );
  return margins === null ? standard : NovelCompositionSettings.forMargins(margins, standard);
}

/**
 * Whether the margins leave enough room for the text.
 */
export function isUsableLayout(layout: PageLayout): boolean {
  return NovelCompositionSettings.is(compositionSettings(layout, 0));
}

/**
 * Margins of the paper's standard layout, as the starting point for custom ones.
 */
export function standardMargins(paper: Paper): PageMargins {
  const { topMm, bottomMm, innerMm, outerMm } = compositionSettings(
    { paper, margins: null },
    0,
  ).page;
  return { topMm, bottomMm, innerMm, outerMm };
}

/**
 * Whether two settings place the text of a manuscript in the same way.
 */
export function drawsSamePage(
  left: NovelCompositionSettings,
  right: NovelCompositionSettings,
): boolean {
  const keys = ["topMm", "bottomMm", "innerMm", "outerMm", "lineGapMm", "stageGapMm"] as const;
  return (
    left.appearance.paperSize === right.appearance.paperSize &&
    left.offsets.document.leading === right.offsets.document.leading &&
    keys.every((key) => left.page[key] === right.page[key])
  );
}
