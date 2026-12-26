import { NovelFlowSettings } from "@sushichan044/kg-core";
import type { PageFitError } from "@sushichan044/kg-core";
import { useState } from "react";

import {
  compositionSettings,
  fillCustom,
  linePitchQ,
  placeCustom,
  standardCustom,
} from "./composition-settings";
import type { CustomLayout, PageLayout } from "./composition-settings";
import { NumberField } from "./NumberField";

const edges = [
  ["topMm", "天"],
  ["bottomMm", "地"],
  ["innerMm", "ノド"],
  ["outerMm", "小口"],
] as const;

const rounded = (length: number) => Number(length.toFixed(2));

function refusal(error: PageFitError): string {
  if (error.kind === "InvalidSettings") {
    const { lineLengthEm, linesPerStage, stagesPerPage } = NovelFlowSettings.ranges;
    return `字数は${lineLengthEm.min}〜${lineLengthEm.max}、行数は${linesPerStage.min}〜${linesPerStage.max}、段数は${stagesPerPage.min}〜${stagesPerPage.max}、行送りは文字サイズの1.5倍以上で組めます。`;
  }
  const short = [
    { side: "横", mm: error.widthMm },
    { side: "縦", mm: error.heightMm },
  ]
    .filter(({ mm }) => mm > 0)
    .map(({ side, mm }) => `${side}に${Math.ceil(mm * 10) / 10}mm`);
  return `${short.join("、")}足りません。`;
}

type LayoutFieldsProps = Readonly<{
  layout: PageLayout;
  onChange: (custom: PageLayout["custom"]) => void;
}>;

export function LayoutFields({ layout, onChange }: LayoutFieldsProps) {
  const { paper, custom: saved } = layout;
  // Values that do not fit yet. They stay in the fields so that the user can go on to change others.
  const [draft, setDraft] = useState<Readonly<{ base: PageLayout; value: CustomLayout }> | null>(
    null,
  );
  const pending = draft?.base.paper === paper && draft.base.custom === saved ? draft.value : null;
  const custom = pending ?? saved;
  const placed = custom === null ? null : placeCustom(paper, custom);
  const current = compositionSettings(layout);
  const { page } = current;
  const automatic = { linePitchQ: linePitchQ(current), stageGapMm: page.stageGapMm };

  const change = (next: CustomLayout) => {
    if (placeCustom(paper, next).ok) {
      setDraft(null);
      onChange(next);
    } else setDraft({ base: layout, value: next });
  };

  const actual = (key: (typeof edges)[number][0]) =>
    custom !== null && pending === null && rounded(page[key]) !== rounded(custom.spacing[key])
      ? `実際 ${rounded(page[key])}`
      : undefined;

  const countField = (key: keyof CustomLayout["flow"], label: string) =>
    custom !== null && (
      <NumberField
        label={label}
        range={NovelFlowSettings.ranges[key]}
        value={custom.flow[key]}
        onChange={(value) => {
          if (value !== null) change({ ...custom, flow: { ...custom.flow, [key]: value } });
        }}
      />
    );

  const gapField = (key: keyof typeof automatic, label: string) =>
    custom !== null && (
      <NumberField
        label={label}
        value={custom.spacing[key]}
        automatic={pending === null ? `自動 ${rounded(automatic[key])}` : "自動"}
        onChange={(value) => {
          change({ ...custom, spacing: { ...custom.spacing, [key]: value } });
        }}
      />
    );

  return (
    <>
      <label>
        組み方
        <select
          value={custom === null ? "standard" : "custom"}
          onChange={(event) => {
            setDraft(null);
            onChange(event.currentTarget.value === "custom" ? standardCustom(paper) : null);
          }}
        >
          <option value="standard">標準</option>
          <option value="custom">指定する</option>
        </select>
      </label>
      {custom !== null && (
        <div className="novel-layout-fields">
          {edges.map(([key, label]) => (
            <NumberField
              key={key}
              label={`${label}（mm）`}
              value={custom.spacing[key]}
              actual={actual(key)}
              onChange={(value) => {
                if (value !== null)
                  change({ ...custom, spacing: { ...custom.spacing, [key]: value } });
              }}
            />
          ))}
          <NumberField
            label="文字サイズ（Q）"
            value={custom.fontSizeQ}
            onChange={(value) => {
              if (value !== null) change({ ...custom, fontSizeQ: value });
            }}
          />
          {gapField("linePitchQ", "行送り（Q）")}
          {countField("stagesPerPage", "段数")}
          {custom.flow.stagesPerPage > 1 && gapField("stageGapMm", "段間（mm）")}
          {countField("lineLengthEm", "1行の字数")}
          {countField("linesPerStage", "1段の行数")}
          {placed?.ok === false && <p role="alert">{refusal(placed.error)}</p>}
          <button
            type="button"
            onClick={() => {
              const filled = fillCustom(paper, custom);
              if (filled !== null) change(filled);
            }}
          >
            字数と行数を余白いっぱいにする
          </button>
        </div>
      )}
    </>
  );
}
