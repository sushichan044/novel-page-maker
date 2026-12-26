export type ImageSettings = Readonly<{
  showPageNumber: boolean;
  /**
   * Page number of the first page.
   */
  startPageNumber: number;
  format: "png" | "bmp";
}>;

export const defaultImageSettings: ImageSettings = {
  showPageNumber: true,
  startPageNumber: 1,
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
