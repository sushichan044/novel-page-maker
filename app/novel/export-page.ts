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

export type ExportMessage =
  | {
      kind: "page";
      stem: string;
      pixels: ArrayBuffer;
      width: number;
      height: number;
      alt: string;
      zip: boolean;
    }
  | { kind: "zip" };

export type ExportReply = { kind: "ok"; bytes?: Uint8Array<ArrayBuffer> } | { kind: "error" };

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
