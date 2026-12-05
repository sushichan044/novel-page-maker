import { prepareTextForFont } from "@sushichan044/kg-core";
import type { NovelCompositionSettings } from "@sushichan044/kg-core";

export type Banner = Readonly<{ title: string; author: string }>;

export function bannerText(banner: Banner): string[] {
  return [banner.title.trim(), banner.author.trim()].filter((value) => value.length > 0);
}

/**
 * Number of lines reserved before the body. The title and the author each take a line followed by a
 * blank line, so the reserved width is always a whole number of lines whichever of the two is
 * filled in.
 */
export function creditLines(banner: Banner): 0 | 2 | 4 {
  const count = bannerText(banner).length;
  if (count === 2) return 4;
  return count === 1 ? 2 : 0;
}

export function withCreditLines(
  settings: NovelCompositionSettings,
  lines: number,
): NovelCompositionSettings {
  return {
    ...settings,
    offsets: { ...settings.offsets, document: { leading: lines, trailing: 0 } },
  };
}

type Credit = Readonly<{ kind: "title" | "author"; text: string }>;

/**
 * Draw the title and the author on the lines reserved by `creditLines`. The title takes the first
 * line and the author the third line, or the first line when the title is empty.
 */
export function applyCredits(
  page: HTMLElement,
  banner: Banner,
  fontPreset: Parameters<typeof prepareTextForFont>[1],
): () => void {
  const credits: Credit[] = [];
  const title = banner.title.trim();
  const author = banner.author.trim();
  if (title.length > 0) credits.push({ kind: "title", text: title });
  if (author.length > 0) credits.push({ kind: "author", text: author });
  const lines = page.querySelectorAll<HTMLElement>(".kgv-stage:first-child > .kgv-line");
  const targets = credits.flatMap((credit, index) => {
    const line = lines[index * 2];
    return line === undefined ? [] : [{ credit, line }];
  });

  for (const { credit, line } of targets) {
    line.dataset["creditKind"] = credit.kind;
    line.dataset["creditText"] = prepareTextForFont(credit.text, fontPreset);
  }
  return () => {
    for (const { line } of targets) {
      delete line.dataset["creditKind"];
      delete line.dataset["creditText"];
    }
  };
}
