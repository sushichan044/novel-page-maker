import {
  composeManuscript,
  kakuyomuParser,
  NovelCompositionSettings,
  novelComposer,
  parseManuscript,
} from "@sushichan044/kg-core";
import { unzipSync } from "fflate";
import { assert, expect, test, vi } from "vite-plus/test";

import { withBanner } from "./banner";
import { exportFiles } from "./export-files";

import "@sushichan044/kg-viewer/styles.css";
import "./workspace.css";
import { pageAlt } from "./export-page";
import { defaultExportSettings } from "./export-settings";
import type { ExportSettings } from "./export-settings";
import { defaultPageSettings } from "./page-settings";
import type { PageSettings } from "./page-settings";

test("alt text follows the page's display range in reading order", () => {
  const text = "　吾輩は猫《ねこ》である。\n　こんにちは。";
  const parsed = parseManuscript(text, { parser: kakuyomuParser });
  assert(parsed.ok);
  const composed = composeManuscript(parsed.value, {
    composer: novelComposer,
    settings: NovelCompositionSettings.defaults,
  });
  assert(composed.ok);
  expect(pageAlt(composed.value, 0)).toBe("　吾輩は猫である。\n　こんにちは。");
  expect(pageAlt(composed.value, 0, { title: " 猫 ", author: "" })).toBe(
    "猫\n\n　吾輩は猫である。\n　こんにちは。",
  );
  expect(pageAlt(composed.value, 0, { title: "", author: "著者" })).toBe(
    "著者\n\n　吾輩は猫である。\n　こんにちは。",
  );
  expect(pageAlt(composed.value, 0, { title: "猫", author: "著者" })).toBe(
    "猫\n著者\n\n　吾輩は猫である。\n　こんにちは。",
  );
  expect(pageAlt(composed.value, 1, { title: "猫", author: "著者" })).toBe("");
});

type Banner = { title: string; author: string };

/**
 * Export a short manuscript and return the downloaded file.
 */
async function exportShort(
  options: { paper: "a5" | "a6"; page: number | null; banner: Banner },
  settings: Partial<PageSettings & ExportSettings> = {},
) {
  const parsed = parseManuscript("　吾輩は猫《ねこ》である。", { parser: kakuyomuParser });
  assert(parsed.ok);
  const result = composeManuscript(parsed.value, {
    composer: novelComposer,
    settings: withBanner(
      NovelCompositionSettings.forPaper(options.paper, NovelCompositionSettings.defaults),
      options.banner,
    ),
  });
  assert(result.ok);
  let downloaded: { href: string; name: string } | undefined;
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloaded = { href: this.href, name: this.download };
  });
  try {
    await exportFiles({
      output: {
        composed: result.value,
        diagnostics: [],
        proofreadFailure: null,
        typography: { fontFamily: "serif", fontFaces: [], fontPreset: "mincho", dispose() {} },
      },
      page: options.page,
      banner: options.banner,
      settings: { ...defaultPageSettings, ...defaultExportSettings, ...settings },
      signal: new AbortController().signal,
      onProgress: () => {},
    });
  } finally {
    click.mockRestore();
  }
  assert(downloaded);
  return { name: downloaded.name, blob: await (await fetch(downloaded.href)).blob() };
}

async function readImage(blob: Blob) {
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 124;
    canvas.height = 175;
    const context = canvas.getContext("2d");
    assert(context);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    return {
      width: bitmap.width,
      height: bitmap.height,
      dark: data.filter((value, index) => index % 4 === 0 && value < 240).length,
    };
  } finally {
    bitmap.close();
  }
}

const noBanner: Banner = { title: "", author: "" };

test.each([
  { paper: "a5", width: 3496, height: 4961 },
  { paper: "a6", width: 2480, height: 3496 },
] as const)("captures a nonempty $paper kg page at 600 dpi", async ({ paper, width, height }) => {
  const capture = async (banner: Banner) => {
    const { name, blob } = await exportShort({ paper, page: 0, banner });
    expect(name).toBe("001.png");
    return readImage(blob);
  };

  const blank = await capture(noBanner);
  const titled = await capture({ title: "TITLE", author: "" });
  const signed = await capture({ title: "", author: "AUTHOR" });

  expect([blank.width, blank.height]).toEqual([width, height]);
  expect(blank.dark).toBeGreaterThan(0);
  expect(titled.dark).toBeGreaterThan(blank.dark);
  expect(signed.dark).toBeGreaterThan(blank.dark);
});

test("leaves the page number out of the image when it is turned off", async () => {
  const options = { paper: "a6", page: 0, banner: noBanner } as const;

  const numbered = await readImage((await exportShort(options)).blob);
  const plain = await readImage((await exportShort(options, { showPageNumber: false })).blob);

  expect(plain.dark).toBeLessThan(numbered.dark);
});

test("adds the bleed around the finished page", async () => {
  const { blob } = await exportShort({ paper: "a6", page: 0, banner: noBanner }, { bleedMm: 3 });

  const { width, height } = await readImage(blob);

  expect([width, height]).toEqual([2622, 3638]);
});

test("exports every page as BMP with its alt text", async () => {
  const banner = { title: "猫", author: "" };

  const { name, blob } = await exportShort({ paper: "a6", page: null, banner }, { format: "bmp" });

  expect(name).toMatch(/_猫\.zip$/u);
  const entries = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  expect(Object.keys(entries)).toEqual(["001.bmp", "001.alt.txt"]);
  expect(new TextDecoder().decode(entries["001.alt.txt"])).toBe("猫\n\n　吾輩は猫である。");
  const image = entries["001.bmp"];
  assert(image);
  expect(new TextDecoder().decode(image.subarray(0, 2))).toBe("BM");
});

test.each([
  { title: "", author: "", expected: 0 },
  { title: "猫", author: "", expected: 2 },
  { title: "", author: "著者", expected: 2 },
  { title: " ", author: "著者", expected: 2 },
  { title: "猫", author: "著者", expected: 4 },
])(
  "reserves $expected lines for title '$title' and author '$author'",
  ({ expected, ...banner }) => {
    const { offsets } = withBanner(NovelCompositionSettings.defaults, banner);

    expect(offsets.document.leading).toBe(expected);
  },
);

test("folds a long title on the blank line after it, and reports a longer one", () => {
  const overflows = (length: number) => {
    const parsed = parseManuscript("本文");
    assert(parsed.ok);
    const composed = composeManuscript(parsed.value, {
      composer: novelComposer,
      settings: withBanner(NovelCompositionSettings.defaults, {
        title: "題".repeat(length),
        author: "著者",
      }),
    });
    assert(composed.ok);
    return composed.value.layout.frames.map((frame) => [frame.lines.length, frame.overflows]);
  };

  // A line of 27 characters holds 20 of the title's.
  expect(overflows(40)).toEqual([
    [2, false],
    [1, false],
  ]);
  expect(overflows(41)).toEqual([
    [3, true],
    [1, false],
  ]);
});
