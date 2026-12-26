import { assert, expect, onTestFinished, test, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser/context";
import { render } from "vitest-browser-react";

import { defaultExportSettings } from "../novel/export-settings";
import { defaultPageSettings } from "../novel/page-settings";
import Home from "./_index";

test("previews the restored draft on its own paper", async () => {
  const screen = await render(
    <Home
      loaderData={{
        source: "本文です。",
        notation: "pixiv",
        paper: "a5",
        custom: null,
        title: "題名",
        author: "著者",
        ...defaultPageSettings,
        ...defaultExportSettings,
      }}
    />,
  );

  await expect
    .poll(() => screen.container.querySelectorAll(".kgv-glyph").length, { timeout: 10_000 })
    // The body, the title, and the author.
    .toBe(5 + 2 + 2);
  await expect
    .element(screen.getByRole("textbox", { name: "原稿本文" }))
    .toHaveTextContent("本文です。");
});

const longDraft = {
  source: "　本文です。\n".repeat(100),
  notation: "pixiv",
  paper: "a6",
  custom: null,
  title: "",
  author: "",
  ...defaultPageSettings,
  ...defaultExportSettings,
} as const;

async function resizeWindow(width: number, height: number) {
  const { innerWidth, innerHeight } = window;
  await page.viewport(width, height);
  onTestFinished(() => page.viewport(innerWidth, innerHeight));
}

test("moves the preview to the text being written", async () => {
  await resizeWindow(1280, 800);
  const screen = await render(<Home loaderData={longDraft} />);
  const preview = screen.getByRole("region", { name: "縦書きプレビュー" });
  await expect.element(preview.getByLabelText("1ページ目", { exact: false })).toBeInViewport();
  await screen.getByRole("textbox", { name: "原稿本文" }).click();

  await userEvent.keyboard("{Control>}{End}{/Control}終");

  await expect.element(preview.getByText("終", { exact: true })).toBeInViewport();
});

test("opens the preview at the text being written on a narrow screen", async () => {
  await resizeWindow(390, 800);
  const screen = await render(<Home loaderData={longDraft} />);
  await screen.getByRole("textbox", { name: "原稿本文" }).click();
  await userEvent.keyboard("{Control>}{End}{/Control}終");

  await screen.getByRole("button", { name: "プレビュー" }).click();

  const written = screen
    .getByRole("region", { name: "縦書きプレビュー" })
    .getByText("終", { exact: true });
  await expect.element(written).toBeVisible();
  await expect.element(written).toBeInViewport();
});

test("moves the preview to the diagnostic picked from the menu", async () => {
  await resizeWindow(1280, 800);
  const screen = await render(
    <Home loaderData={{ ...longDraft, source: `${longDraft.source}修正する。` }} />,
  );
  await screen.getByRole("button", { name: "校正" }).click();

  await screen.getByLabelText("校正の指摘").getByRole("button").click();

  await expect
    .element(
      screen.getByRole("region", { name: "縦書きプレビュー" }).getByText("修", { exact: true }),
    )
    .toBeInViewport();
});

test("applies the page number settings to the preview", async () => {
  await resizeWindow(1280, 800);
  const screen = await render(<Home loaderData={longDraft} />);
  const numbers = () =>
    [...screen.container.querySelectorAll<HTMLElement>(".kgv-folio")]
      .slice(0, 2)
      .map((folio) => folio.dataset["text"]);
  await expect.poll(numbers, { timeout: 10_000 }).toEqual(["1", "2"]);
  const settings = screen.container.querySelector(".novel-settings > summary");
  assert(settings);
  await userEvent.click(settings);

  await screen.getByRole("spinbutton", { name: "開始番号" }).fill("15");
  await expect.poll(numbers).toEqual(["15", "16"]);
  await screen.getByRole("checkbox", { name: "ノンブル" }).click();

  await expect.poll(numbers).toEqual([]);
  await expect
    .element(screen.getByRole("spinbutton", { name: "開始番号" }))
    .not.toBeInTheDocument();
});

test("applies the margins and the first page's side to the preview", async () => {
  await resizeWindow(1280, 800);
  const screen = await render(<Home loaderData={{ ...longDraft, paper: "a5" }} />);
  // Millimeters from the edges of the first page, which is 148 mm wide, to its text.
  const margins = () => {
    const [sheet, text] = [".kgv-page", ".kgv-page-grid"].map((selector) =>
      screen.container.querySelector(selector)?.getBoundingClientRect(),
    );
    assert.isDefined(sheet);
    assert.isDefined(text);
    const mm = (length: number) => Math.round((length * 148) / sheet.width);
    return {
      top: mm(text.top - sheet.top),
      bottom: mm(sheet.bottom - text.bottom),
      left: mm(text.left - sheet.left),
      right: mm(sheet.right - text.right),
    };
  };
  const settings = screen.container.querySelector(".novel-settings > summary");
  assert(settings);
  await userEvent.click(settings);

  await screen.getByRole("combobox", { name: "組み方" }).selectOptions("指定する");
  await screen.getByRole("spinbutton", { name: "天（mm）" }).fill("11");
  await screen.getByRole("spinbutton", { name: "地（mm）" }).fill("9");
  await screen.getByRole("spinbutton", { name: "ノド（mm）" }).fill("15");
  await screen.getByRole("spinbutton", { name: "小口（mm）" }).fill("8");

  await expect.poll(margins).toEqual({ top: 11, bottom: 9, left: 15, right: 8 });
  await screen.getByRole("combobox", { name: "開始ページ" }).selectOptions("左");
  await expect.poll(margins).toEqual({ top: 11, bottom: 9, left: 8, right: 15 });
});

test("keeps the characters and lines when the margins change, unless asked to fill them", async () => {
  await resizeWindow(1280, 800);
  const screen = await render(<Home loaderData={{ ...longDraft, paper: "a5" }} />);
  const settings = screen.container.querySelector(".novel-settings > summary");
  assert(settings);
  await userEvent.click(settings);
  const field = (name: string) => screen.getByRole("spinbutton", { name });
  await screen.getByRole("combobox", { name: "組み方" }).selectOptions("指定する");

  await field("天（mm）").fill("10");
  await field("地（mm）").fill("10");
  await field("ノド（mm）").fill("15");
  await field("小口（mm）").fill("10");

  await expect.element(screen.getByText("余白ちょうどに組みます。")).toBeVisible();
  await expect.element(field("1行の字数")).toHaveValue(27);
  await expect.element(field("1段の行数")).toHaveValue(23);
  await expect.element(field("段数")).toHaveValue(2);

  await field("段間（mm）").fill("10");

  await expect.element(screen.getByText(/地18\.55mm、小口10mmになります。/u)).toBeVisible();

  await field("行送り（Q）").fill("21");
  await field("文字サイズ（Q）").fill("12");

  // 23 lines of 12Q (3 mm) at a pitch of 21Q (5.25 mm) take 118.5 of the 123 mm.
  await expect.element(screen.getByText(/小口14\.5mmになります。/u)).toBeVisible();
  await expect.element(field("行送り（Q）")).toHaveValue(21);

  await field("文字サイズ（Q）").fill("12.7");
  await field("行送り（Q）").fill("");
  await screen.getByRole("button", { name: "字数と行数を余白いっぱいにする" }).click();

  await expect.element(field("1行の字数")).toHaveValue(28);
  await expect.element(field("1段の行数")).toHaveValue(24);
});

test("keeps the last layout until the values fit", async () => {
  await resizeWindow(1280, 800);
  const screen = await render(<Home loaderData={longDraft} />);
  const settings = screen.container.querySelector(".novel-settings > summary");
  assert(settings);
  await userEvent.click(settings);
  // Percentage of the paper, because the fitted zoom can change when a scrollbar appears.
  const width = () => {
    const [sheet, text] = [".kgv-page", ".kgv-page-grid"].map((selector) =>
      screen.container.querySelector(selector)?.getBoundingClientRect(),
    );
    assert.isDefined(sheet);
    assert.isDefined(text);
    return Math.round((text.width / sheet.width) * 100);
  };
  await screen.getByRole("combobox", { name: "組み方" }).selectOptions("指定する");
  await expect.poll(width, { timeout: 10_000 }).toBeGreaterThan(0);
  const before = width();
  const inner = screen.getByRole("spinbutton", { name: "ノド（mm）" });

  await inner.fill("40");
  await expect.element(screen.getByRole("alert")).toBeVisible();
  await userEvent.tab();

  await expect.element(inner).toHaveValue(40);
  expect(width()).toBe(before);

  await screen.getByRole("spinbutton", { name: "1段の行数" }).fill("10");

  await expect.element(screen.getByRole("alert")).not.toBeInTheDocument();
  await expect.poll(width).not.toBe(before);
});

function catchDownloads() {
  const files: Array<{ name: string; blob: Promise<Blob> }> = [];
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    const read = async () => (await fetch(this.href)).blob();
    files.push({ name: this.download, blob: read() });
  });
  onTestFinished(() => {
    click.mockRestore();
  });
  return files;
}

async function openExport(source: string) {
  await resizeWindow(1280, 800);
  const screen = await render(
    <Home loaderData={{ ...longDraft, source, paper: "a6", title: "題名", author: "著者" }} />,
  );
  await screen.getByRole("button", { name: "書き出し" }).click({ timeout: 10_000 });
  const dialog = screen.getByRole("dialog", { name: "書き出し" });
  await dialog.getByText("PDF", { exact: true }).click();
  return dialog;
}

test("exports every page as one PDF with the chosen bleed", async () => {
  const files = catchDownloads();
  const dialog = await openExport(longDraft.source);
  await expect.element(dialog.getByRole("group", { name: "ページ" })).not.toBeInTheDocument();
  await dialog.getByText("3mm").click();

  await dialog.getByRole("button", { name: /を書き出す$/u }).click();

  await expect.element(dialog.getByText("書き出しました")).toBeVisible();
  const [file] = files;
  assert(file);
  expect(file.name).toMatch(/_著者_題名\.pdf$/u);
  const pdf = await (await file.blob).text();
  // A6 (105 x 148 mm) with 3 mm on every side, in points.
  expect(pdf).toContain("/MediaBox [0 0 314.6457 436.5354]");
  expect(pdf).toMatch(/\/Type \/Pages \/Count [2-9]/u);
});

test("tells which characters keep the manuscript from becoming a PDF", async () => {
  const files = catchDownloads();
  const dialog = await openExport("猫🐈です。");

  await dialog.getByRole("button", { name: /を書き出す$/u }).click();

  await expect.element(dialog.getByText("「🐈」（1ページ目）", { exact: false })).toBeVisible();
  expect(files).toEqual([]);
});

test("exports only the visible page as an image", async () => {
  const files = catchDownloads();
  const dialog = await openExport(longDraft.source);
  await dialog.getByText("PNG", { exact: true }).click();
  await dialog.getByText("1ページ目", { exact: true }).click();

  await dialog.getByRole("button", { name: /を書き出す$/u }).click();

  await expect.element(dialog.getByText("書き出しました")).toBeVisible();
  expect(files.map(({ name }) => name)).toEqual(["001.png"]);
});

test("reports the characters of the title that keep it out of the PDF", async () => {
  await resizeWindow(1280, 800);
  const screen = await render(
    <Home loaderData={{ ...longDraft, source: "本文です。", title: "題名🐈" }} />,
  );
  await screen.getByRole("button", { name: "書き出し" }).click({ timeout: 10_000 });
  const dialog = screen.getByRole("dialog", { name: "書き出し" });
  await dialog.getByText("PDF", { exact: true }).click();

  await dialog.getByRole("button", { name: /を書き出す$/u }).click();

  await expect.element(dialog.getByText("「🐈」（1ページ目）", { exact: false })).toBeVisible();
});
