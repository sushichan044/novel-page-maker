import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "novel-page-maker",
    compatibilityDate: "2026-12-04",
    compatibilityFlags: ["nodejs_compat", "global_fetch_strictly_public"],
    entrypoint: "./server/app.ts",
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
  },
});
