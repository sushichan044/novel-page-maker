import { Menu } from "@base-ui/react/menu";
import type { ManuscriptOutput } from "@sushichan044/kg-viewer";
import { useEffect, useRef, useState } from "react";
import type { TransitionStartFunction } from "react";
import DownloadIcon from "~icons/lucide/download";
import StopIcon from "~icons/lucide/square";

import type { Banner } from "./banner";
import { downloadFile, pageAlt, pageStem } from "./export-page";
import type { ImageSettings } from "./image-settings";

const loadExport = () => import("./export-images");
const menuItemClass = "cursor-pointer rounded px-3 py-2 data-highlighted:bg-slate-100";

type ExportControlsProps = {
  banner: Banner;
  image: ImageSettings;
  /**
   * Null while there is no result that matches the draft.
   */
  output: ManuscriptOutput | null;
  page: number;
  busy: boolean;
  startExport: TransitionStartFunction;
};

export function ExportControls({
  banner,
  image,
  output,
  page: visiblePage,
  busy,
  startExport,
}: ExportControlsProps) {
  const job = useRef<AbortController | null>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState("");
  const total = output?.composed.layout.pages.length ?? 0;
  const page = Math.min(visiblePage, Math.max(0, total - 1));
  const unavailable = total === 0 || busy;

  useEffect(() => () => job.current?.abort(), []);
  useEffect(() => {
    if (busy) cancelButton.current?.focus({ preventScroll: true });
    else if (restoreFocus.current) {
      restoreFocus.current = false;
      menuButton.current?.focus({ preventScroll: true });
    }
  }, [busy]);

  const runExport = (singlePage: number | null) => {
    if (output === null || job.current !== null) return;
    const controller = new AbortController();
    job.current = controller;
    setFailed(false);
    setStatus("書き出しを準備中…");
    startExport(async () => {
      try {
        const { exportImages } = await loadExport();
        controller.signal.throwIfAborted();
        await exportImages({
          output,
          page: singlePage,
          banner,
          image,
          signal: controller.signal,
          onProgress: (done, count) => {
            setStatus(`書き出し中 ${done}/${count}`);
          },
        });
        setStatus("書き出しました");
      } catch (error) {
        setFailed(!controller.signal.aborted);
        setStatus(
          controller.signal.aborted
            ? "書き出しを中止しました"
            : error instanceof Error
              ? error.message
              : "書き出せませんでした。",
        );
      } finally {
        job.current = null;
        restoreFocus.current = document.activeElement === cancelButton.current;
      }
    });
  };

  const downloadAlt = () => {
    if (!output || unavailable) return;
    downloadFile(
      new Blob([pageAlt(output.composed, page, banner)], { type: "text/plain;charset=utf-8" }),
      `${pageStem(page, total)}.alt.txt`,
    );
  };

  return (
    <div className="relative flex items-center gap-2">
      <output
        className={
          busy || failed
            ? "absolute top-full right-0 z-40 mt-2 w-max max-w-56 rounded-md border bg-white px-3 py-2 text-sm tabular-nums"
            : "sr-only"
        }
      >
        {status}
      </output>
      {busy ? (
        <button
          aria-label="書き出しをキャンセル"
          className="grid size-11 place-items-center rounded-md border"
          onClick={() => job.current?.abort()}
          ref={cancelButton}
          data-tip="書き出しをキャンセル"
          type="button"
        >
          <StopIcon aria-hidden="true" />
        </button>
      ) : (
        <Menu.Root>
          <Menu.Trigger
            aria-label="書き出し"
            className="grid size-11 place-items-center rounded-md border disabled:opacity-40"
            disabled={unavailable}
            ref={menuButton}
            data-tip="書き出し"
          >
            <DownloadIcon aria-hidden="true" />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner align="end" className="z-50" sideOffset={8}>
              <Menu.Popup className="min-w-48 rounded-lg border border-slate-300 bg-white p-1 text-sm text-slate-900 shadow-lg">
                <Menu.Item
                  className={menuItemClass}
                  onClick={() => {
                    runExport(null);
                  }}
                >
                  全ページを ZIP で保存
                </Menu.Item>
                <Menu.Item
                  className={menuItemClass}
                  onClick={() => {
                    runExport(page);
                  }}
                >
                  このページの {image.format.toUpperCase()}
                </Menu.Item>
                <Menu.Item className={menuItemClass} onClick={downloadAlt}>
                  このページの alt テキスト
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      )}
    </div>
  );
}
