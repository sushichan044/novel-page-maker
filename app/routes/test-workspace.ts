import { assert, onTestFinished } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser/context";

import { defaultExportSettings } from "../novel/export-settings";
import { defaultPageSettings } from "../novel/page-settings";

export const longDraft = {
  source: "　本文です。\n".repeat(100),
  notation: "pixiv",
  paper: "a6",
  custom: null,
  font: "mincho",
  rules: {},
  title: "",
  author: "",
  ...defaultPageSettings,
  ...defaultExportSettings,
} as const;

export async function resizeWindow(width: number, height: number) {
  const { innerWidth, innerHeight } = window;
  await page.viewport(width, height);
  onTestFinished(() => page.viewport(innerWidth, innerHeight));
}

export async function openSettings(container: Element) {
  const summary = container.querySelector('summary[aria-label="原稿設定"]');
  assert(summary);
  await userEvent.click(summary);
}
