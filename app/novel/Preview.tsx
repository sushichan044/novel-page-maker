import type { NovelCompositionSettings } from "@sushichan044/kg-core";
import { NovelViewer } from "@sushichan044/kg-viewer";
import type { ManuscriptOutput, NovelViewHandle } from "@sushichan044/kg-viewer";
import { useLayoutEffect, useRef } from "react";
import type { Ref } from "react";

import { applyCredits } from "./banner";
import type { Banner } from "./banner";
import type { ImageSettings } from "./image-settings";

type PreviewProps = Readonly<{
  /**
   * Null shows a blank page.
   */
  output: ManuscriptOutput | null;
  settings: NovelCompositionSettings;
  banner: Banner;
  image: ImageSettings;
  state: "current" | "composing" | "failed";
  onRetry: () => void;
  onPageChange: (page: number) => void;
  ref?: Ref<NovelViewHandle>;
}>;

export function Preview({
  output,
  settings,
  banner,
  image,
  state,
  onRetry,
  onPageChange,
  ref,
}: PreviewProps) {
  const root = useRef<HTMLDivElement>(null);
  const { title, author } = banner;

  // The viewer cannot draw the credits, so write them to its first page before it is painted.
  useLayoutEffect(() => {
    if (output === null) return;
    const page = root.current?.querySelector<HTMLElement>('.kgv-page[data-page-index="0"]');
    return page ? applyCredits(page, { title, author }, output.typography.fontPreset) : undefined;
  }, [author, output, title]);

  return (
    <div className="novel-preview-content" ref={root}>
      <NovelViewer
        ref={ref}
        className={output !== null && state !== "current" ? "novel-preview-stale" : undefined}
        composed={output?.composed ?? null}
        settings={settings}
        typography={output?.typography}
        diagnostics={output?.diagnostics}
        fit
        showGrid={false}
        showPageNumber={image.showPageNumber}
        startPageNumber={image.startPageNumber}
        startPageSide={image.startPageSide}
        onViewEvent={(event) => {
          onPageChange(event.page);
        }}
      />
      {state === "composing" && <output className="sr-only">組版中…</output>}
      {state === "failed" && (
        <div className="novel-preview-overlay">
          <div className="novel-preview-error">
            <output>プレビューを生成できませんでした。</output>
            <button type="button" onClick={onRetry}>
              再試行
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
