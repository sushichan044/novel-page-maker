import { isStartPageNumber, maxStartPageNumber } from "./image-settings";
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
