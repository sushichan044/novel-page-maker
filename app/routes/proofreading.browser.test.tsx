import { assert, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser/context";
import { render } from "vitest-browser-react";

import Home from "./_index";
import { longDraft, openSettings, resizeWindow } from "./test-workspace";

function fontOf(container: Element): string {
  const glyph = container.querySelector(".kgv-glyph");
  assert(glyph);
  return getComputedStyle(glyph).fontFamily;
}

test("moves the preview to the diagnostic picked from the menu", async () => {
  await resizeWindow(1280, 800);
  const screen = await render(
    <Home loaderData={{ ...longDraft, source: `${longDraft.source}修正する。` }} />,
  );
  await screen.getByRole("button", { name: /^校正/u }).click();

  await screen.getByRole("button", { name: /の本文へ移動$/u }).click();

  await expect
    .element(
      screen.getByRole("region", { name: "縦書きプレビュー" }).getByText("修", { exact: true }),
    )
    .toBeInViewport();
});

test("fixes one diagnostic, then every other one, and undoes the last fix in one step", async () => {
  await resizeWindow(1280, 800);
  const source = "「またか。」\n　そう...ですか\n　走った--止まった";
  const screen = await render(<Home loaderData={{ ...longDraft, source }} />);
  const editor = screen.getByRole("textbox", { name: "原稿本文" });
  const lines = () => [...editor.element().children].map(({ textContent }) => textContent);
  await screen.getByRole("button", { name: /^校正/u }).click();

  await screen.getByRole("button", { name: "削除する" }).click();
  await expect.poll(lines).toEqual(["「またか」", "　そう...ですか", "　走った--止まった"]);
  await screen.getByRole("button", { name: "2件をまとめて直す" }).click();

  await expect.poll(lines).toEqual(["「またか」", "　そう……ですか", "　走った――止まった"]);
  await expect.element(screen.getByText("指摘はありません")).toBeVisible();
  await userEvent.keyboard("{Control>}z{/Control}");
  await expect.poll(lines).toEqual(["「またか」", "　そう...ですか", "　走った--止まった"]);
});

test("selects the text of a diagnostic pressed in the preview", async () => {
  await resizeWindow(390, 800);
  const screen = await render(<Home loaderData={{ ...longDraft, source: "　そう...ですか" }} />);
  await screen.getByRole("button", { name: "プレビュー" }).click();

  await screen
    .getByRole("region", { name: "縦書きプレビュー" })
    .getByRole("button")
    .first()
    .click();

  await expect.element(screen.getByRole("textbox", { name: "原稿本文" })).toHaveFocus();
  expect(getSelection()?.toString()).toBe("...");
});

test("proofreads with the chosen rules and draws the chosen font", async () => {
  await resizeWindow(1280, 800);
  const screen = await render(<Home loaderData={{ ...longDraft, source: "　走った--止まった" }} />);
  const lint = screen.getByRole("button", { name: /^校正/u });
  await expect.element(lint).toHaveAccessibleName("校正 1件");
  await openSettings(screen.container);

  await screen.getByText("校正のルール").click();
  await screen.getByRole("checkbox", { name: /^ダッシュ/u }).click();
  await expect.element(lint).toHaveAccessibleName("校正");
  await screen.getByRole("combobox", { name: "書体" }).selectOptions("源暎こぶり明朝");

  await expect.poll(() => fontOf(screen.container)).toContain("GenEi");
});
