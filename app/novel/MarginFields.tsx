import { useState } from "react";

import { compositionSettings, isUsableLayout, standardMargins } from "./composition-settings";
import type { PageLayout } from "./composition-settings";

const edges = [
  ["topMm", "天"],
  ["bottomMm", "地"],
  ["innerMm", "ノド"],
  ["outerMm", "小口"],
] as const;

type MarginFieldsProps = Readonly<{
  layout: PageLayout;
  disabled: boolean;
  onChange: (margins: PageLayout["margins"]) => void;
}>;

export function MarginFields({ layout, disabled, onChange }: MarginFieldsProps) {
  const { paper, margins } = layout;
  const [refused, setRefused] = useState(false);
  const { lineLengthEm, linesPerStage, stagesPerPage } = compositionSettings(layout, 0).flow;

  return (
    <fieldset className="novel-setting-fields" disabled={disabled}>
      <legend>余白</legend>
      <label>
        余白の決め方
        <select
          value={margins === null ? "standard" : "custom"}
          onChange={(event) => {
            setRefused(false);
            onChange(event.currentTarget.value === "custom" ? standardMargins(paper) : null);
          }}
        >
          <option value="standard">標準</option>
          <option value="custom">指定する</option>
        </select>
      </label>
      {margins !== null &&
        edges.map(([edge, label]) => (
          <label key={edge}>
            {label}（mm）
            <input
              type="number"
              min={0}
              step="any"
              defaultValue={margins[edge]}
              onChange={(event) => {
                const value = event.currentTarget.valueAsNumber;
                const next = { ...margins, [edge]: value };
                const usable = value >= 0 && isUsableLayout({ paper, margins: next });
                setRefused(!usable);
                if (usable) onChange(next);
              }}
              // An empty or unusable value is not saved, so show the saved one again.
              onBlur={(event) => {
                event.currentTarget.value = String(margins[edge]);
                setRefused(false);
              }}
            />
          </label>
        ))}
      <p>
        {refused
          ? "この余白では本文を組めません。"
          : `${lineLengthEm}字×${linesPerStage}行×${stagesPerPage}段`}
      </p>
    </fieldset>
  );
}
