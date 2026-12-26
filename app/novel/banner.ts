import type { NovelCompositionSettings, TextFrame } from "@sushichan044/kg-core";

export type Banner = Readonly<{ title: string; author: string }>;

type Credit = Readonly<{ kind: "title" | "author"; text: string }>;

function credits({ title, author }: Banner): Credit[] {
  const entries: Credit[] = [
    { kind: "title", text: title.trim() },
    { kind: "author", text: author.trim() },
  ];
  return entries.filter(({ text }) => text.length > 0);
}

export function bannerText(banner: Banner): string[] {
  return credits(banner).map(({ text }) => text);
}

/**
 * Lines for each credit. The second one stays blank unless the title folds.
 */
const linesPerCredit = 2;
const titleScale = 1.3;

/**
 * Put the title and the author in frames on the first page, and keep the body off their lines. Two
 * credits take four lines and one takes two, so the body always starts on a whole line.
 */
export function withBanner(
  settings: NovelCompositionSettings,
  banner: Banner,
): NovelCompositionSettings {
  const { flow, appearance, offsets, page } = settings;
  const entries = credits(banner);
  const cellMm = appearance.fontSizeQ / 4;
  const pitchMm = cellMm + page.lineGapMm;

  const frames = entries.map(({ kind, text }, index): TextFrame => {
    const lines = kind === "title" ? linesPerCredit : 1;
    const scale = kind === "title" ? titleScale : 1;
    return {
      page: "first",
      text,
      // Center the first line of the frame on the line of the body that it stands for.
      rightMm: index * linesPerCredit * pitchMm - (cellMm * (scale - 1)) / 2,
      topMm: 0,
      widthMm: (lines - 1) * pitchMm + cellMm * scale,
      heightMm: flow.lineLengthEm * cellMm,
      fontSizeQ: appearance.fontSizeQ * scale,
      linePitchQ: pitchMm * 4,
      align: kind === "title" ? "start" : "end",
    };
  });

  const leading = entries.length * linesPerCredit;
  return { ...settings, offsets: { ...offsets, document: { leading, trailing: 0 } }, frames };
}
