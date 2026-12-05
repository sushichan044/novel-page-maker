import { Menu } from "@base-ui/react/menu";
import type { ManuscriptOutput } from "@sushichan044/kg-viewer";
import { useEffect, useRef, useState } from "react";
import DownloadIcon from "~icons/lucide/download";
import StopIcon from "~icons/lucide/square";

import type { Banner } from "./banner";
import { downloadFile, pageAlt, pageStem } from "./export-page";

const loadExport = () => import("./export-images");

type ExportControlsProps = {
  banner: Banner;
  output: ManuscriptOutput | null;
  page: number;
  disabled: boolean;
  onBusyChange: (busy: boolean) => void;
};

export function ExportControls({
  banner,
  output,
  page,
  disabled,
  onBusyChange,
}: ExportControlsProps) {
  const job = useRef<AbortController | null>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState("");
  const total = output?.composed.layout.pages.length ?? 0;
  const unavailable = disabled || total === 0 || busy;
  const pageUnavailable = unavailable || page < 0 || page >= total;

  useEffect(() => () => job.current?.abort(), []);
  useEffect(() => {
    if (busy) cancelButton.current?.focus({ preventScroll: true });
    else if (restoreFocus.current) {
      restoreFocus.current = false;
      menuButton.current?.focus({ preventScroll: true });
    }
  }, [busy]);

  const runExport = async (singlePage: number | null) => {
    if (!output || unavailable || (singlePage !== null && pageUnavailable) || job.current) return;
    const controller = new AbortController();
    job.current = controller;
    setFailed(false);
    setBusy(true);
    onBusyChange(true);
    setStatus("書き出しを準備中…");
    try {
      const { exportImages } = await loadExport();
      controller.signal.throwIfAborted();
      await exportImages(
        output,
        singlePage,
        controller.signal,
        (done, count) => {
          setStatus(`書き出し中 ${done}/${count}`);
        },
        banner,
      );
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
      setBusy(false);
      onBusyChange(false);
    }
  };

  const downloadAlt = () => {
    if (!output || pageUnavailable) return;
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
                  className="cursor-pointer rounded px-3 py-2 data-highlighted:bg-slate-100"
                  onClick={() => void runExport(null)}
                >
                  全ページを ZIP で保存
                </Menu.Item>
                <Menu.Item
                  className="cursor-pointer rounded px-3 py-2 data-highlighted:bg-slate-100"
                  disabled={pageUnavailable}
                  onClick={() => void runExport(page)}
                >
                  このページの PNG
                </Menu.Item>
                <Menu.Item
                  className="cursor-pointer rounded px-3 py-2 data-highlighted:bg-slate-100"
                  disabled={pageUnavailable}
                  onClick={downloadAlt}
                >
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
