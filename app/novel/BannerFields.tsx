import type { Banner } from "./banner";

type BannerFieldsProps = {
  banner: Banner;
  /**
   * Whether the text does not fit on its lines.
   */
  overflows: boolean;
  onChange: (patch: Partial<Banner>) => void;
};

export function BannerFields({ banner, overflows, onChange }: BannerFieldsProps) {
  return (
    <fieldset className="novel-setting-fields">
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
      {overflows && <p role="alert">長すぎて、見出しの行に収まっていません。</p>}
    </fieldset>
  );
}
