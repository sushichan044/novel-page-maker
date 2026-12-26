import { assert, expect, onTestFinished, test } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser/context";
import { render } from "vitest-browser-react";

import { defaultImageSettings } from "../novel/image-settings";
import Home from "./_index";

test("previews the restored draft on its own paper", async () => {
  const screen = await render(
    <Home
      loaderData={{
        source: "本文です。",
        notation: "pixiv",
        paper: "a5",
        margins: null,
        title: "題名",
        author: "著者",
        ...defaultImageSettings,
      }}
    />,
  );

  await expect
    .poll(() => screen.container.querySelectorAll(".kgv-glyph").length, { timeout: 10_000 })
    .toBe(5);
  expect(screen.container.querySelectorAll("[data-credit-text]")).toHaveLength(2);
  await expect
    .element(screen.getByRole("textbox", { name: "原稿本文" }))
    .toHaveTextContent("本文です。");
});

const longDraft = {
  source: "　本文です。\n".repeat(100),
  notation: "pixiv",
  paper: "a6",
  margins: null,
  title: "",
  author: "",
  ...defaultImageSettings,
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

  await screen.getByRole("combobox", { name: "余白の決め方" }).selectOptions("指定する");
  await screen.getByRole("spinbutton", { name: "天（mm）" }).fill("11");
  await screen.getByRole("spinbutton", { name: "地（mm）" }).fill("9");
  await screen.getByRole("spinbutton", { name: "ノド（mm）" }).fill("15");
  await screen.getByRole("spinbutton", { name: "小口（mm）" }).fill("8");

  await expect.poll(margins).toEqual({ top: 11, bottom: 9, left: 15, right: 8 });
  await screen.getByRole("combobox", { name: "開始ページ" }).selectOptions("左");
  await expect.poll(margins).toEqual({ top: 11, bottom: 9, left: 8, right: 15 });
});

test("keeps the last usable margins", async () => {
  await resizeWindow(1280, 800);
  const screen = await render(<Home loaderData={longDraft} />);
  const settings = screen.container.querySelector(".novel-settings > summary");
  assert(settings);
  await userEvent.click(settings);
  await screen.getByRole("combobox", { name: "余白の決め方" }).selectOptions("指定する");
  const inner = screen.getByRole("spinbutton", { name: "ノド（mm）" });

  await inner.fill("90");
  await expect.element(screen.getByText("この余白では本文を組めません。")).toBeVisible();
  await userEvent.tab();

  await expect.element(inner).toHaveValue(16);
  await expect.element(screen.getByText("41字×17行×1段")).toBeVisible();
});
