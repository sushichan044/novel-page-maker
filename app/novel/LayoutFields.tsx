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

const counts = [
  ["lineLengthEm", "1行の字数"],
  ["linesPerStage", "1段の行数"],
  ["stagesPerPage", "段数"],
] as const;

const edges = [
  ["topMm", "天"],
  ["bottomMm", "地"],
  ["innerMm", "ノド"],
  ["outerMm", "小口"],
] as const;

const gaps = [
  ["linePitchQ", "行送り（Q）"],
  ["stageGapMm", "段間（mm）"],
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
  disabled: boolean;
  onChange: (custom: PageLayout["custom"]) => void;
}>;

export function LayoutFields({ layout, disabled, onChange }: LayoutFieldsProps) {
  const { paper, custom: saved } = layout;
  // Values that do not fit yet. They stay in the fields so that the user can go on to change others.
  const [draft, setDraft] = useState<Readonly<{ base: PageLayout; value: CustomLayout }> | null>(
    null,
  );
  const pending = draft?.base.paper === paper && draft.base.custom === saved ? draft.value : null;
  const custom = pending ?? saved;
  const placed = custom === null ? null : placeCustom(paper, custom);
  const current = compositionSettings(layout, 0);
  const { flow, page } = current;
  const automatic = { linePitchQ: linePitchQ(current), stageGapMm: page.stageGapMm };

  const change = (next: CustomLayout) => {
    if (placeCustom(paper, next).ok) {
      setDraft(null);
      onChange(next);
    } else setDraft({ base: layout, value: next });
  };

  return (
    <fieldset className="novel-setting-fields" disabled={disabled}>
      <legend>組み方</legend>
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
      {custom === null ? (
        <p>{`${flow.lineLengthEm}字×${flow.linesPerStage}行×${flow.stagesPerPage}段`}</p>
      ) : (
        <>
          {counts.map(([key, label]) => (
            <NumberField
              key={key}
              label={label}
              range={NovelFlowSettings.ranges[key]}
              value={custom.flow[key]}
              onChange={(value) => {
                if (value !== null) change({ ...custom, flow: { ...custom.flow, [key]: value } });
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
          {edges.map(([key, label]) => (
            <NumberField
              key={key}
              label={`${label}（mm）`}
              value={custom.spacing[key]}
              onChange={(value) => {
                if (value !== null)
                  change({ ...custom, spacing: { ...custom.spacing, [key]: value } });
              }}
            />
          ))}
          {gaps
            .filter(([key]) => key === "linePitchQ" || custom.flow.stagesPerPage > 1)
            .map(([key, label]) => (
              <NumberField
                key={key}
                label={label}
                value={custom.spacing[key]}
                automatic={pending === null ? `自動 ${rounded(automatic[key])}` : "自動"}
                onChange={(value) => {
                  change({ ...custom, spacing: { ...custom.spacing, [key]: value } });
                }}
              />
            ))}
          {placed?.ok === false ? (
            <p role="alert">{`${refusal(placed.error)}直すまでは、前の組み方のままです。`}</p>
          ) : rounded(page.bottomMm) > rounded(custom.spacing.bottomMm) ||
            rounded(page.outerMm) > rounded(custom.spacing.outerMm) ? (
            <p>
              {`余りを広げて、地${rounded(page.bottomMm)}mm、小口${rounded(page.outerMm)}mmになります。`}
            </p>
          ) : (
            <p>余白ちょうどに組みます。</p>
          )}
          <button
            type="button"
            onClick={() => {
              const filled = fillCustom(paper, custom);
              if (filled !== null) change(filled);
            }}
          >
            字数と行数を余白いっぱいにする
          </button>
        </>
      )}
    </fieldset>
  );
}
