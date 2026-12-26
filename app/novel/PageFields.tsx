import { isStartPageNumber, maxStartPageNumber } from "./page-settings";
import type { PageSettings } from "./page-settings";

type PageFieldsProps = Readonly<{
  page: PageSettings;
  onChange: (patch: Partial<PageSettings>) => void;
}>;

export function PageFields({ page, onChange }: PageFieldsProps) {
  return (
    <fieldset className="novel-setting-fields">
      <legend>ページ</legend>
      <label>
        ノンブル
        <input
          type="checkbox"
          checked={page.showPageNumber}
          onChange={(event) => {
            onChange({ showPageNumber: event.currentTarget.checked });
          }}
        />
      </label>
      {page.showPageNumber && (
        <label>
          開始番号
          <input
            type="number"
            min={1}
            max={maxStartPageNumber}
            defaultValue={page.startPageNumber}
            onChange={(event) => {
              const value = event.currentTarget.valueAsNumber;
              if (isStartPageNumber(value)) onChange({ startPageNumber: value });
            }}
            // An empty or out-of-range value is not saved, so show the saved one again.
            onBlur={(event) => {
              event.currentTarget.value = String(page.startPageNumber);
            }}
          />
        </label>
      )}
      <label>
        開始ページ
        <select
          value={page.startPageSide}
          onChange={(event) => {
            onChange({ startPageSide: event.currentTarget.value === "left" ? "left" : "right" });
          }}
        >
          <option value="right">右</option>
          <option value="left">左</option>
        </select>
      </label>
    </fieldset>
  );
}
