import { NovelCompositionSettings } from "@sushichan044/kg-core";

import { withCreditLines } from "./banner";
import type { Paper } from "./draft";

export function compositionSettings(paper: Paper, leading: number): NovelCompositionSettings {
  return NovelCompositionSettings.forPaper(
    paper,
    withCreditLines(NovelCompositionSettings.defaults, leading),
  );
}
