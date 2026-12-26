import type { ManuscriptOutput } from "@sushichan044/kg-viewer";
import { exportPageImages, exportPdf } from "@sushichan044/kg-viewer/export";
import type { MissingGlyph } from "@sushichan044/kg-viewer/export";
import { strToU8, zipSync } from "fflate";

import { applyCredits, bannerText } from "./banner";
import type { Banner } from "./banner";
import { archiveName, downloadFile, pageAlt, pageStem } from "./export-page";
import type { ExportFormat, ExportSettings } from "./export-settings";
import type { PageSettings } from "./page-settings";

type ExportOptions = Readonly<{
  output: ManuscriptOutput;
  /**
   * Zero-based page to export as an image, or `null` for every page as a ZIP. A PDF always has
   * every page.
   */
  page: number | null;
  banner: Banner;
  settings: PageSettings & ExportSettings;
  signal: AbortSignal;
  onProgress: (done: number, total: number) => void;
}>;

const maxReportedGlyphs = 5;

function missingGlyphsMessage(glyphs: readonly MissingGlyph[]): string {
  const reported = glyphs
    .slice(0, maxReportedGlyphs)
    .map(({ text, pages }) => `「${text}」（${(pages[0] ?? 0) + 1}ページ目）`)
    .join("");
  const rest = glyphs.length - maxReportedGlyphs;
  return `書体に無い字があるため、PDFにできません。${reported}${rest > 0 ? `ほか${rest}字` : ""}`;
}

async function savePdf({
  output: { composed, typography },
  banner,
  settings: { showPageNumber, startPageNumber, startPageSide, bleedMm },
  signal,
}: ExportOptions) {
  const pdf = await exportPdf({
    composed,
    typography,
    title: bannerText({ ...banner, author: "" })[0] ?? "小説ページ",
    showPageNumber,
    startPageNumber,
    startPageSide,
    bleedMm,
    signal,
  });
  if (!pdf.ok) throw new Error(missingGlyphsMessage(pdf.error.glyphs));
  downloadFile(new Blob([pdf.value], { type: "application/pdf" }), `${archiveName(banner)}.pdf`);
}

async function saveImages(
  {
    output: { composed, typography },
    page,
    banner,
    settings: { showPageNumber, startPageNumber, startPageSide, bleedMm },
    signal,
    onProgress,
  }: ExportOptions,
  format: Exclude<ExportFormat, "pdf">,
) {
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

/**
 * Export the manuscript and download the file.
 */
export async function exportFiles(options: ExportOptions): Promise<void> {
  const { format } = options.settings;
  await (format === "pdf" ? savePdf(options) : saveImages(options, format));
}
