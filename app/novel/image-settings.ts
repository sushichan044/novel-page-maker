export const bleeds = [0, 3, 5] as const;

export type ImageSettings = Readonly<{
  showPageNumber: boolean;
  /**
   * Page number of the first page.
   */
  startPageNumber: number;
  /**
   * Side of the spread the first page is on. It decides which side the inner margin is.
   */
  startPageSide: "left" | "right";
  /**
   * Bleed added around the finished page of the images. The preview shows the finished page.
   */
  bleedMm: (typeof bleeds)[number];
  format: "png" | "bmp";
}>;

export const defaultImageSettings: ImageSettings = {
  showPageNumber: true,
  startPageNumber: 1,
  startPageSide: "right",
  bleedMm: 0,
  format: "png",
};

export const maxStartPageNumber = 9999;

export function isStartPageNumber(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= maxStartPageNumber
  );
}
