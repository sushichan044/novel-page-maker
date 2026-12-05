import {
  composeManuscript,
  kakuyomuParser,
  NovelCompositionSettings,
  novelComposer,
  parseManuscript,
} from "@sushichan044/kg-core";
import { unzipSync } from "fflate";
import { assert, expect, test, vi } from "vite-plus/test";

import { creditLines, withCreditLines } from "./banner";
import { exportImages } from "./export-images";

import "@sushichan044/kg-viewer/styles.css";
import "./workspace.css";
import { pageAlt } from "./export-page";
import type { ExportMessage, ExportReply } from "./export-protocol";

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

test("the export worker pairs UTF-8 alt text with its PNG and records 600 dpi", async () => {
  const worker = new Worker(new URL("./export.worker.ts", import.meta.url), { type: "module" });
  const send = (message: ExportMessage) =>
    new Promise<ExportReply>((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<ExportReply>) => {
        resolve(event.data);
      };
      worker.onerror = () => {
        reject(new Error("Export worker failed"));
      };
      worker.postMessage(message);
    });

  try {
    const pixels = new Uint8ClampedArray([0, 0, 0, 255]).buffer;
    const page = { kind: "page", stem: "002", width: 1, height: 1, alt: "猫", pixels } as const;
    const single = await send({ ...page, zip: false });
    assert(single.kind === "ok");
    assert(single.bytes);
    await send({ ...page, zip: true });
    const archive = await send({ kind: "zip" });
    assert(archive.kind === "ok");
    assert(archive.bytes);
    const entries = unzipSync(archive.bytes);
    const image = entries["002.png"];
    assert(image);
    expect(image).toEqual(single.bytes);
    expect(new TextDecoder().decode(entries["002.alt.txt"])).toBe("猫");
    const header = new DataView(image.buffer, image.byteOffset, image.byteLength);
    expect([header.getUint32(16), header.getUint32(20), header.getUint32(41)]).toEqual([
      1, 1, 23622,
    ]);
  } finally {
    worker.terminate();
  }
});

async function captureDarkPixels(
  paper: "a5" | "a6",
  banner: { title: string; author: string },
  size: { width: number; height: number },
) {
  const parsed = parseManuscript("　吾輩は猫《ねこ》である。", { parser: kakuyomuParser });
  assert(parsed.ok);
  const result = composeManuscript(parsed.value, {
    composer: novelComposer,
    // Reserve the credit lines for both captures so only the credit text differs.
    settings: NovelCompositionSettings.forPaper(
      paper,
      withCreditLines(NovelCompositionSettings.defaults, 2),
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
    await exportImages({
      output: {
        composed: result.value,
        diagnostics: [],
        proofreadFailure: null,
        typography: { fontFamily: "serif", fontFaces: [], fontPreset: "mincho", dispose() {} },
      },
      page: 0,
      banner,
      signal: new AbortController().signal,
      onProgress: () => {},
    });
    assert(downloaded);
    expect(downloaded.name).toBe("001.png");
    const bitmap = await createImageBitmap(await (await fetch(downloaded.href)).blob());
    try {
      expect([bitmap.width, bitmap.height]).toEqual([size.width, size.height]);
      const canvas = document.createElement("canvas");
      canvas.width = 124;
      canvas.height = 175;
      const context = canvas.getContext("2d");
      assert(context);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return context
        .getImageData(0, 0, canvas.width, canvas.height)
        .data.filter((value, index) => index % 4 === 0 && value < 240).length;
    } finally {
      bitmap.close();
    }
  } finally {
    click.mockRestore();
  }
}

test.each([
  { paper: "a5", width: 3496, height: 4961 },
  { paper: "a6", width: 2480, height: 3496 },
] as const)("captures a nonempty $paper kg page at 600 dpi", async ({ paper, width, height }) => {
  const size = { width, height };
  const blank = await captureDarkPixels(paper, { title: "", author: "" }, size);
  expect(blank).toBeGreaterThan(0);
  expect(await captureDarkPixels(paper, { title: "TITLE", author: "" }, size)).toBeGreaterThan(
    blank,
  );
  expect(await captureDarkPixels(paper, { title: "", author: "AUTHOR" }, size)).toBeGreaterThan(
    blank,
  );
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
    expect(creditLines(banner)).toBe(expected);
  },
);
