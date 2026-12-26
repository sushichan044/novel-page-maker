import { FontPreset, FontPresetId } from "@sushichan044/kg-core";
import type { BuiltInRuleEntries } from "@sushichan044/kg-core/lint";
import { ProofreadingRules } from "@sushichan044/kg-viewer";
import Settings from "~icons/lucide/settings-2";

import type { Banner } from "./banner";
import { BannerFields } from "./BannerFields";
import { placeCustom } from "./composition-settings";
import type { PageLayout } from "./composition-settings";
import type { Draft } from "./draft";
import { LayoutFields } from "./LayoutFields";
import type { PageSettings } from "./page-settings";
import { PageFields } from "./PageFields";

export type ManuscriptSettings = Pick<Draft, "notation" | keyof PageLayout>;

type SettingsMenuProps = {
  settings: ManuscriptSettings;
  banner: Banner;
  bannerOverflows: boolean;
  page: PageSettings;
  rules: BuiltInRuleEntries;
  onSettingsChange: (settings: ManuscriptSettings) => void;
  onBannerChange: (patch: Partial<Banner>) => void;
  onPageChange: (patch: Partial<PageSettings>) => void;
  onRulesChange: (rules: BuiltInRuleEntries) => void;
};

export function SettingsMenu({
  settings,
  banner,
  bannerOverflows,
  page,
  rules,
  onSettingsChange,
  onBannerChange,
  onPageChange,
  onRulesChange,
}: SettingsMenuProps) {
  return (
    <details className="novel-menu" name="novel-menu">
      <summary aria-label="原稿設定" data-tip="原稿設定">
        <Settings aria-hidden="true" />
      </summary>
      <div className="novel-menu-panel novel-settings-panel">
        <div className="novel-setting-fields">
          <label>
            記法
            <select
              value={settings.notation}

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
          <label>
            書体
            <select
              value={settings.font}
              onChange={(event) => {
                const font = event.currentTarget.value;
                if (FontPresetId.is(font)) onSettingsChange({ ...settings, font });
              }}
            >
              {FontPreset.all.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <LayoutFields
            layout={settings}

            onChange={(custom) => {
              onSettingsChange({ ...settings, custom });
            }}
          />
        </div>
        <BannerFields banner={banner} overflows={bannerOverflows} onChange={onBannerChange} />
        <PageFields page={page} onChange={onPageChange} />
        <details className="novel-rules">
          <summary>校正のルール</summary>
          <ProofreadingRules rules={rules} onChange={onRulesChange} />
        </details>
      </div>
    </details>
  );
}
