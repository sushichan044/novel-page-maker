/**
 * Drizzle-kit has responsibility to manage production migrations.
 *
 * Local migration is performed by `vp run setup:db` command.
 */
import { defineConfig } from "drizzle-kit";

import { PROD } from "./dev/constants.ts";

// NOTE: process.env values are only used in production migrations and set via Workers Builds.
export default defineConfig({
  dbCredentials: {
    // oxlint-disable-next-line typescript/no-non-null-assertion
    accountId: process.env["CLOUDFLARE_ACCOUNT_ID"]!,
    databaseId: PROD.d1.databaseId,
    // oxlint-disable-next-line typescript/no-non-null-assertion
    token: process.env["CLOUDFLARE_D1_TOKEN"]!,
  },
  dialect: "sqlite",
  driver: "d1-http",
  out: "./shared/db/migrations/",
  schema: "./shared/db/schema.ts",
});
