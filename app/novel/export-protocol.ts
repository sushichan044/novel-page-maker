export type ExportMessage =
  | {
      kind: "page";
      stem: string;
      pixels: ArrayBuffer;
      width: number;
      height: number;
      alt: string;
      zip: boolean;
    }
  | { kind: "zip" };

export type ExportReply = { kind: "ok"; bytes?: Uint8Array<ArrayBuffer> } | { kind: "error" };
