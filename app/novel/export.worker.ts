import { strToU8, zipSync } from "fflate";

import type { ExportMessage, ExportReply } from "./export-protocol";
import { monochromePng } from "./png-encoder";

const entries = new Map<string, Uint8Array>();
self.addEventListener("message", (event: MessageEvent<ExportMessage>) => {
  const message = event.data;
  try {
    if (message.kind === "zip") {
      const bytes = new Uint8Array(zipSync(Object.fromEntries(entries), { level: 0 }));
      entries.clear();
      self.postMessage({ kind: "ok", bytes } satisfies ExportReply, { transfer: [bytes.buffer] });
      return;
    }

    const { width, height, pixels, stem, alt, zip } = message;
    const bytes = monochromePng({ width, height, data: new Uint8ClampedArray(pixels) });
    if (zip) {
      entries.set(`${stem}.png`, bytes);
      entries.set(`${stem}.alt.txt`, strToU8(alt));
      self.postMessage({ kind: "ok" } satisfies ExportReply);
    } else {
      self.postMessage({ kind: "ok", bytes } satisfies ExportReply, { transfer: [bytes.buffer] });
    }
  } catch {
    self.postMessage({ kind: "error" } satisfies ExportReply);
  }
});
