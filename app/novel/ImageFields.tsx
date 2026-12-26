import { bleeds, isStartPageNumber, maxStartPageNumber } from "./image-settings";
import type { ImageSettings } from "./image-settings";

type ImageFieldsProps = Readonly<{
  image: ImageSettings;
  disabled: boolean;
  onChange: (patch: Partial<ImageSettings>) => void;
}>;

export function ImageFields({ image, disabled, onChange }: ImageFieldsProps) {
  return (
    <fieldset className="novel-setting-fields" disabled={disabled}>
      <legend>ページと画像</legend>
      <label>
        ノンブル
        <input
          type="checkbox"
          checked={image.showPageNumber}
          onChange={(event) => {
            onChange({ showPageNumber: event.currentTarget.checked });
          }}
        />
      </label>
      {image.showPageNumber && (
        <label>
          開始番号
          <input
            type="number"
            min={1}
            max={maxStartPageNumber}
            defaultValue={image.startPageNumber}
            onChange={(event) => {
              const value = event.currentTarget.valueAsNumber;
              if (isStartPageNumber(value)) onChange({ startPageNumber: value });
            }}
            // An empty or out-of-range value is not saved, so show the saved one again.
            onBlur={(event) => {
              event.currentTarget.value = String(image.startPageNumber);
            }}
          />
        </label>
      )}
      <label>
        開始ページ
        <select
          value={image.startPageSide}
          onChange={(event) => {
            onChange({ startPageSide: event.currentTarget.value === "left" ? "left" : "right" });
          }}
        >
          <option value="right">右</option>
          <option value="left">左</option>
        </select>
      </label>
      <label>
        塗り足し
        <select
          value={image.bleedMm}
          onChange={(event) => {
            const value = Number(event.currentTarget.value);
            onChange({ bleedMm: bleeds.find((bleed) => bleed === value) ?? 0 });
          }}
        >
          {bleeds.map((bleed) => (
            <option key={bleed} value={bleed}>
              {bleed === 0 ? "なし" : `${bleed}mm`}
            </option>
          ))}
        </select>
      </label>
      <label>
        画像の形式
        <select
          value={image.format}
          onChange={(event) => {
            onChange({ format: event.currentTarget.value === "bmp" ? "bmp" : "png" });
          }}
        >
          <option value="png">PNG</option>
          <option value="bmp">BMP</option>
        </select>
      </label>
    </fieldset>
  );
}
