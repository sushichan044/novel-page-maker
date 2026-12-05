import { bindings, defineConfig } from "cf/config";

import { PROD } from "./dev/constants.ts";

export default defineConfig({
  worker: {
    name: "novel-page-maker",
    compatibilityDate: "2026-11-29",
    compatibilityFlags: ["nodejs_compat", "global_fetch_strictly_public"],
    entrypoint: "./server/app.ts",
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    env: {
      DB: bindings.d1({
        name: "novel-page-maker-db",
        id: PROD.d1.databaseId,
      }),
    },
  },
});
