import Settings from "~icons/lucide/settings-2";

import type { Banner } from "./banner";
import { BannerFields } from "./BannerFields";
import type { Draft } from "./draft";

export type ManuscriptSettings = Pick<Draft, "notation" | "paper">;

type SettingsMenuProps = {
  settings: ManuscriptSettings;
  banner: Banner;
  disabled: boolean;
  onSettingsChange: (settings: ManuscriptSettings) => void;
  onBannerChange: (patch: Partial<Banner>) => void;
};

export function SettingsMenu({
  settings,
  banner,
  disabled,
  onSettingsChange,
  onBannerChange,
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
              onSettingsChange({ ...settings, paper });
            }}
          >
            <option value="a5">A5</option>
            <option value="a6">A6</option>
          </select>
        </label>
        <BannerFields banner={banner} disabled={disabled} onChange={onBannerChange} />
      </div>
    </details>
  );
}
