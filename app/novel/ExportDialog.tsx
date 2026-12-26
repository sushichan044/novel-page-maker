import { Dialog } from "@base-ui/react/dialog";
import type { ManuscriptOutput } from "@sushichan044/kg-viewer";
import { useEffect, useRef, useState, useTransition } from "react";
import type { ReactNode } from "react";
import DownloadIcon from "~icons/lucide/download";

import { bannerText } from "./banner";
import type { Banner } from "./banner";
import type { Paper } from "./composition-settings";
import { downloadFile, pageAlt, pageStem } from "./export-page";
import { bleeds, exportFormats } from "./export-settings";
import type { ExportSettings } from "./export-settings";
import type { PageSettings } from "./page-settings";

const loadExport = () => import("./export-files");

type ChoicesProps<Value> = Readonly<{
  legend: string;
  name: string;
  options: ReadonlyArray<Readonly<{ value: Value; label: ReactNode }>>;
  value: Value;
  disabled: boolean;
  onChange: (value: Value) => void;
}>;

function Choices<Value extends string | number>({
  legend,
  name,
  options,
  value: selected,
  disabled,
  onChange,
}: ChoicesProps<Value>) {
  return (
    <fieldset disabled={disabled}>
      <legend>{legend}</legend>
      <div className="novel-export-choices">
        {options.map(({ value, label }) => (
          <label key={value}>
            <input
              type="radio"
              name={name}
              checked={value === selected}
              onChange={() => {
                onChange(value);
              }}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type Status = Readonly<{ text: string; failed?: boolean }>;

const idle: Status = { text: "" };

type ExportDialogProps = Readonly<{
  banner: Banner;
  paper: Paper;
  settings: PageSettings & ExportSettings;
  onSettingsChange: (patch: Partial<ExportSettings>) => void;
  /**
   * Null while there is no result that matches the draft.
   */
  output: ManuscriptOutput | null;
  /**
   * Zero-based page shown in the preview.
   */
  page: number;
}>;

/**
 * The settings that change only the exported files, and the export itself. The dialog is modal and
 * stays open during an export, so the draft does not change under it.
 */
export function ExportDialog({
  banner,
  paper,
  settings,
  onSettingsChange,
  output,
  page: visiblePage,
}: ExportDialogProps) {
  const job = useRef<AbortController | null>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<"all" | "page">("all");
  const [status, setStatus] = useState(idle);
  const [busy, startExport] = useTransition();
  const { format, bleedMm } = settings;
  const total = output?.composed.layout.pages.length ?? 0;
  const page = Math.min(visiblePage, Math.max(0, total - 1));

  useEffect(() => () => job.current?.abort(), []);

  const runExport = () => {
    if (output === null || job.current !== null) return;
    const controller = new AbortController();
    job.current = controller;
    setStatus({ text: "書き出しを準備中…" });
    startExport(async () => {
      try {
        const { exportFiles } = await loadExport();
        controller.signal.throwIfAborted();
        await exportFiles({
          output,
          page: range === "page" ? page : null,
          banner,
          settings,
          signal: controller.signal,
          onProgress: (done, count) => {
            setStatus({ text: `書き出し中 ${done}/${count}` });
          },
        });
        setStatus({ text: "書き出しました" });
      } catch (error) {
        if (controller.signal.aborted) setStatus({ text: "書き出しを中止しました" });
        else
          setStatus({
            text: error instanceof Error ? error.message : "書き出せませんでした。",
            failed: true,
          });
      } finally {
        job.current = null;
      }
    });
  };

  const downloadAlt = () => {
    if (output === null) return;
    downloadFile(
      new Blob([pageAlt(output.composed, page, banner)], { type: "text/plain;charset=utf-8" }),
      `${pageStem(page, total)}.alt.txt`,
    );
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setStatus(idle);
        setOpen(next);
      }}
    >
      <Dialog.Trigger
        aria-label="書き出し"
        className="grid size-11 place-items-center rounded-md border disabled:opacity-40"
        data-tip="書き出し"
        disabled={total === 0}
      >
        <DownloadIcon aria-hidden="true" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="novel-export-backdrop" />
        <Dialog.Popup className="novel-export" initialFocus={startButton}>
          <Dialog.Title>書き出し</Dialog.Title>
          <Choices
            legend="形式"
            name="export-format"
            options={exportFormats.map((value) => ({ value, label: value.toUpperCase() }))}
            value={format}
            disabled={busy}
            onChange={(value) => {
              onSettingsChange({ format: value });
            }}
          />
          {format !== "pdf" && (
            <Choices
              legend="ページ"
              name="export-range"
              options={[
                { value: "all", label: `全${total}ページ` },
                { value: "page", label: `${page + 1}ページ目だけ` },
              ]}
              value={range}
              disabled={busy}
              onChange={setRange}
            />
          )}
          <Choices
            legend="塗り足し"
            name="export-bleed"
            options={bleeds.map((value) => ({ value, label: value === 0 ? "なし" : `${value}mm` }))}
            value={bleedMm}
            disabled={busy}
            onChange={(value) => {
              onSettingsChange({ bleedMm: value });
            }}
          />
          <p className="novel-export-note">
            {`${paper.toUpperCase()}、${
              format === "pdf"
                ? `全${total}ページを1つのPDFにします。`
                : range === "all"
                  ? "全ページの画像とaltテキストをZIPにまとめます。"
                  : `${page + 1}ページ目を1枚の画像にします。`
            }`}
          </p>
          {/* kg cannot draw them in a PDF yet. */}
          {format === "pdf" && bannerText(banner).length > 0 && (
            <p className="novel-export-note">
              先頭ページのタイトルと著者名は、PDFにはまだ入りません。その分の行は空きます。
            </p>
          )}
          {format !== "pdf" && range === "page" && (
            <button className="novel-export-alt" type="button" onClick={downloadAlt}>
              このページのaltテキストを保存
            </button>
          )}
          <output className="novel-export-status" data-failed={status.failed}>
            {status.text}
          </output>
          <div className="novel-export-actions">
            {busy ? (
              <button type="button" onClick={() => job.current?.abort()}>
                中止
              </button>
            ) : (
              <Dialog.Close>閉じる</Dialog.Close>
            )}
            {/* Keeps the focus during an export, so it is not disabled natively. */}
            <button
              aria-disabled={busy}
              className="novel-export-start"
              onClick={runExport}
              ref={startButton}
              type="button"
            >
              書き出す
            </button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
