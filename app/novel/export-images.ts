import type { ManuscriptOutput } from "@sushichan044/kg-viewer";
import { exportPageImages } from "@sushichan044/kg-viewer/export";
import { strToU8, zipSync } from "fflate";

import { applyCredits } from "./banner";
import type { Banner } from "./banner";
import { archiveName, downloadFile, pageAlt, pageStem } from "./export-page";
import type { ImageSettings } from "./image-settings";

type ExportOptions = Readonly<{
  output: ManuscriptOutput;
  /**
   * Zero-based page to export as an image, or `null` for every page as a ZIP.
   */
  page: number | null;
  banner: Banner;
  image: ImageSettings;
  signal: AbortSignal;
  onProgress: (done: number, total: number) => void;
}>;

export async function exportImages({
  output: { composed, typography },
  page,
  banner,
  image: { format, showPageNumber, startPageNumber, startPageSide, bleedMm },
  signal,
  onProgress,
}: ExportOptions) {
  const count = composed.layout.pages.length;
  const images = exportPageImages({
    composed,
    typography,
    format,
    showPageNumber,
    startPageNumber,
    startPageSide,
    bleedMm,
    signal,
    ...(page === null ? {} : { pages: [page] }),
    decoratePage: (paper, index) => {
      if (index === 0) applyCredits(paper, banner, typography.fontPreset);
    },
  });

  const entries: Record<string, Uint8Array> = {};
  let done = 0;
  for await (const { index, bytes } of images) {
    const stem = pageStem(index, count);
    if (page !== null) {
      downloadFile(new Blob([bytes], { type: `image/${format}` }), `${stem}.${format}`);
      return;
    }
    entries[`${stem}.${format}`] = bytes;
    entries[`${stem}.alt.txt`] = strToU8(pageAlt(composed, index, banner));
    done += 1;
    onProgress(done, count);
  }
  // PNG files are already compressed.
  const archive = zipSync(entries, { level: format === "png" ? 0 : 6 });
  downloadFile(new Blob([archive], { type: "application/zip" }), `${archiveName(banner)}.zip`);
}
