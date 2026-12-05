import type { NovelComposedManuscript } from "@sushichan044/kg-core";

import { bannerText } from "./banner";
import type { Banner } from "./banner";

export function pageAlt(composed: NovelComposedManuscript, index: number, banner?: Banner): string {
  const range = composed.layout.pages[index]?.range?.display;
  const body = range ? composed.parsed.displayText.slice(range.start, range.end) : "";
  const lines = index === 0 && banner ? bannerText(banner) : [];
  if (lines.length === 0) return body;
  return body === "" ? lines.join("\n") : `${lines.join("\n")}\n\n${body}`;
}

export function pageStem(index: number, count: number): string {
  return String(index + 1).padStart(Math.max(3, String(count).length), "0");
}

function sanitizeNamePart(text: string): string {
  return text
    .replaceAll(/[\\/:*?"<>|\p{Cc}]/gu, " ")
    .replaceAll(/\s+/gu, " ")
    .trim();
}

/**
 * `yyyymmdd_hhmm_<author>_<title>`. Blank parts are omitted so that underscores never repeat, and
 * `小説ページ` stands in when both are blank.
 */
export function archiveName(banner: Banner, now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  const date = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}`;
  const parts = [banner.author, banner.title]
    .map((part) => sanitizeNamePart(part))
    .filter((part) => part !== "");
  return [date, time, ...(parts.length > 0 ? parts : ["小説ページ"])].join("_");
}

export function downloadFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = name;
  link.href = url;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);
}
