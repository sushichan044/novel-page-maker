import { NovelViewer } from "@sushichan044/kg-viewer";
import type { ManuscriptOutput } from "@sushichan044/kg-viewer";
import { snapdom } from "@zumer/snapdom";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

import { applyCredits } from "./banner";
import type { Banner } from "./banner";
import { archiveName, downloadFile, pageAlt, pageStem } from "./export-page";
import type { ExportMessage, ExportReply } from "./export-protocol";
import { exportDpi } from "./png-encoder";

function send(worker: Worker, message: ExportMessage, signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<Uint8Array<ArrayBuffer> | undefined>((resolve, reject) => {
    const listeners = new AbortController();
    const options = { once: true, signal: listeners.signal };
    const fail = () => {
      listeners.abort();
      reject(new Error("画像を書き出せませんでした。"));
    };
    const abort = () => {
      listeners.abort();
      reject(new DOMException("書き出しを中止しました", "AbortError"));
    };
    worker.addEventListener("error", fail, options);
    worker.addEventListener("messageerror", fail, options);
    worker.addEventListener(
      "message",
      (event: MessageEvent<ExportReply>) => {
        listeners.abort();
        if (event.data.kind === "ok") resolve(event.data.bytes);
        else fail();
      },
      options,
    );
    signal.addEventListener("abort", abort, options);
    try {
      worker.postMessage(message, message.kind === "page" ? [message.pixels] : []);
    } catch {
      fail();
    }
  });
}

type ExportOptions = Readonly<{
  output: ManuscriptOutput;
  /**
   * Zero-based page to export as a PNG, or `null` for every page as a ZIP.
   */
  page: number | null;
  banner: Banner;
  signal: AbortSignal;
  onProgress: (done: number, total: number) => void;
}>;

export async function exportImages({
  output: { composed, typography },
  page,
  banner,
  signal,
  onProgress,
}: ExportOptions) {
  const { pages, geometry } = composed.layout;
  const width = Math.round((geometry.paperWidthMm * exportDpi) / 25.4);
  const height = Math.round((geometry.paperHeightMm * exportDpi) / 25.4);
  const indices = page === null ? pages.map((_, index) => index) : [page];
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.inert = true;
  host.style.cssText = "position:fixed;top:0;left:-200vw;pointer-events:none";
  let worker: Worker | undefined;
  document.body.append(host);
  const root = createRoot(host);
  try {
    await document.fonts.ready;
    let bytes: Uint8Array<ArrayBuffer> | undefined;
    let restoreCredits: (() => void) | null = null;
    for (const [offset, index] of indices.entries()) {
      signal.throwIfAborted();
      restoreCredits?.();
      const item = pages[index];
      if (!item) throw new Error("ページを準備できませんでした。");
      // Render one page at a time to keep both DOM and canvas memory bounded.
      flushSync(() => {
        root.render(
          <NovelViewer
            composed={{ ...composed, layout: { ...composed.layout, pages: [item] } }}
            showGrid={false}
            startPageSide={index % 2 === 0 ? "right" : "left"}
            typography={typography}
          />,
        );
      });
      const element = host.querySelector<HTMLElement>(".kgv-page");
      const folio = element?.querySelector<HTMLElement>(".kgv-folio");
      if (!element || !folio) throw new Error("ページを準備できませんでした。");
      if (index === 0) restoreCredits = applyCredits(element, banner, typography.fontPreset);
      folio.dataset["text"] = String(index + 1);
      element.style.boxShadow = "none";
      // eslint-disable-next-line no-await-in-loop
      const canvas = await snapdom.toCanvas(element, {
        width,
        height,
        dpr: 1,
        backgroundColor: "#ffffff",
        embedFonts: true,
        localFonts: typography.fontFaces.map((face) => ({ ...face })),
      });
      let pixels: ArrayBuffer;
      try {
        signal.throwIfAborted();
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context || canvas.width !== width || canvas.height !== height) {
          throw new Error("このブラウザーでは必要な解像度で画像を生成できませんでした。");
        }
        pixels = context.getImageData(0, 0, width, height).data.buffer;
      } finally {
        canvas.width = 0;
        canvas.height = 0;
      }
      worker ??= new Worker(new URL("./export.worker.ts", import.meta.url), { type: "module" });
      // eslint-disable-next-line no-await-in-loop
      bytes = await send(
        worker,
        {
          kind: "page",
          stem: pageStem(index, pages.length),
          width,
          height,
          pixels,
          alt: pageAlt(composed, index, banner),
          zip: page === null,
        },
        signal,
      );
      onProgress(offset + 1, indices.length);
    }
    if (page === null && worker) bytes = await send(worker, { kind: "zip" }, signal);
    signal.throwIfAborted();
    if (!bytes) throw new Error("画像を書き出せませんでした。");
    const name =
      page === null ? `${archiveName(banner)}.zip` : `${pageStem(page, pages.length)}.png`;
    downloadFile(
      new Blob([bytes], { type: page === null ? "application/zip" : "image/png" }),
      name,
    );
  } finally {
    worker?.terminate();
    root.unmount();
    host.remove();
  }
}
