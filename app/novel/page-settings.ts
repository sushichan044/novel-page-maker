/**
 * Settings of the pages besides the text. The preview and every exported file follow them.
 */
export type PageSettings = Readonly<{
  showPageNumber: boolean;
  /**
   * Page number of the first page.
   */
  startPageNumber: number;
  /**
   * Side of the spread the first page is on. It decides which side the inner margin is.
   */
  startPageSide: "left" | "right";
}>;

export const defaultPageSettings: PageSettings = {
  showPageNumber: true,
  startPageNumber: 1,
  startPageSide: "right",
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
