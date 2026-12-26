import type { Banner } from "./banner";

type BannerFieldsProps = {
  banner: Banner;
  disabled: boolean;
  onChange: (patch: Partial<Banner>) => void;
};

export function BannerFields({ banner, disabled, onChange }: BannerFieldsProps) {
  return (
    <fieldset className="novel-setting-fields" disabled={disabled}>
      <legend>先頭ページの見出し</legend>
      <label>
        タイトル
        <input
          type="text"
          value={banner.title}
          onChange={(event) => {
            onChange({ title: event.currentTarget.value });
          }}
        />
      </label>
      <label>
        著者
        <input
          type="text"
          value={banner.author}
          onChange={(event) => {
            onChange({ author: event.currentTarget.value });
          }}
        />
      </label>
    </fieldset>
  );
}
