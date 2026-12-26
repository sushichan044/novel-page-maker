export const bleeds = [0, 3, 5] as const;
export const exportFormats = ["pdf", "png", "bmp"] as const;

export type ExportFormat = (typeof exportFormats)[number];

/**
 * Settings that change only the exported files, not the preview.
 */
export type ExportSettings = Readonly<{
  format: ExportFormat;
  /**
   * Bleed added around the finished page.
   */
  bleedMm: (typeof bleeds)[number];
}>;

export const defaultExportSettings: ExportSettings = { format: "png", bleedMm: 0 };
