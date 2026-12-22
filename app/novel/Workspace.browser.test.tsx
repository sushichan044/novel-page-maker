import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, test as base } from "vite-plus/test";

import { Workspace } from "./Workspace";

function previewState(container: HTMLElement): "blank" | "credits only" | "composed" {
  if (container.querySelector(".kgv-glyph") !== null) return "composed";
  return container.querySelector("[data-credit-text]") === null ? "blank" : "credits only";
}

const test = base.extend("container", ({}, { onCleanup }) => {
  localStorage.setItem("novel-page-maker:source:v1", "本文です。");
  localStorage.setItem(
    "novel-page-maker:settings:v1",
    JSON.stringify({ notation: "pixiv", paper: "a5", title: "題名", author: "著者" }),
  );
  const container = document.createElement("div");
  container.innerHTML = renderToString(<Workspace />);
  document.body.append(container);
  const root = hydrateRoot(container, <Workspace />);
  onCleanup(() => {
    root.unmount();
    container.remove();
    localStorage.clear();
  });
  return container;
});

test("never shows the credits without the body while restoring a draft", async ({
  container,
  onTestFinished,
}) => {
  const states: string[] = [];
  const observer = new MutationObserver(() => {
    states.push(previewState(container));
  });
  observer.observe(container, { attributes: true, childList: true, subtree: true });
  onTestFinished(() => {
    observer.disconnect();
  });

  await expect.poll(() => states, { timeout: 10_000 }).toContain("composed");

  expect(states).not.toContain("credits only");
});
