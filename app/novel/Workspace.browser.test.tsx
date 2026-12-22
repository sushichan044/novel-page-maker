import { expect, test } from "vite-plus/test";
import { render } from "vitest-browser-react";

import { Workspace } from "./Workspace";

test("previews the restored draft on its own paper", async () => {
  const screen = await render(
    <Workspace
      initialDraft={{
        source: "本文です。",
        notation: "pixiv",
        paper: "a5",
        title: "題名",
        author: "著者",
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
