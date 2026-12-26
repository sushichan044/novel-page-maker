import Settings from "~icons/lucide/settings-2";

import type { Banner } from "./banner";
import { BannerFields } from "./BannerFields";
import { placeCustom } from "./composition-settings";
import type { PageLayout } from "./composition-settings";
import type { Draft } from "./draft";
import type { ImageSettings } from "./image-settings";
import { ImageFields } from "./ImageFields";
import { LayoutFields } from "./LayoutFields";

export type ManuscriptSettings = Pick<Draft, "notation" | keyof PageLayout>;

type SettingsMenuProps = {
  settings: ManuscriptSettings;
  banner: Banner;
  image: ImageSettings;
  disabled: boolean;
  onSettingsChange: (settings: ManuscriptSettings) => void;
  onBannerChange: (patch: Partial<Banner>) => void;
  onImageChange: (patch: Partial<ImageSettings>) => void;
};

export function SettingsMenu({
  settings,
  banner,
  image,
  disabled,
  onSettingsChange,
  onBannerChange,
  onImageChange,
}: SettingsMenuProps) {
  return (
    <details className="novel-settings">
      <summary aria-label="原稿設定" data-tip="原稿設定">
        <Settings aria-hidden="true" />
      </summary>
      <div className="novel-settings-panel">
        <label>
          記法
          <select
            value={settings.notation}
            disabled={disabled}
            onChange={(event) => {
              const notation = event.currentTarget.value === "pixiv" ? "pixiv" : "kakuyomu";
              onSettingsChange({ ...settings, notation });
            }}
          >
            <option value="kakuyomu">カクヨム</option>
            <option value="pixiv">pixiv</option>
          </select>
        </label>
        <label>
          判型
          <select
            value={settings.paper}
            disabled={disabled}
            onChange={(event) => {
              const paper = event.currentTarget.value === "a6" ? "a6" : "a5";
              // A layout made for the other paper may not fit on this one.
              const { custom } = settings;
              const fits = custom !== null && placeCustom(paper, custom).ok;
              onSettingsChange({ ...settings, paper, custom: fits ? custom : null });
            }}
          >
            <option value="a5">A5</option>
            <option value="a6">A6</option>
          </select>
        </label>
        <LayoutFields
          layout={settings}
          disabled={disabled}
          onChange={(custom) => {
            onSettingsChange({ ...settings, custom });
          }}
        />
        <BannerFields banner={banner} disabled={disabled} onChange={onBannerChange} />
        <ImageFields image={image} disabled={disabled} onChange={onImageChange} />
      </div>
    </details>
  );
}
