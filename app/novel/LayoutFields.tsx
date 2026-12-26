import { NovelFlowSettings, PageFitError } from "@sushichan044/kg-core";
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
          {placed?.ok === false && <p role="alert">{PageFitError.describe(placed.error)}</p>}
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
