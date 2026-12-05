import { cors } from "hono/cors";
import { csrf } from "hono/csrf";
import { HTTPException } from "hono/http-exception";
import { logger } from "hono/logger";
import { secureHeaders } from "hono/secure-headers";
import { createRequestHandler } from "react-router";
// oxlint-disable-next-line typescript/ban-ts-comment, typescript/prefer-ts-expect-error
// @ts-ignore virtual module provided by React Router at build time
import * as build from "virtual:react-router/server-build";

import { localOrigin, prodOrigin } from "../shared/url";
import { honoFactory } from "./hono";

const app = honoFactory.createApp();

if (import.meta.env.DEV) {
  app.use("*", logger());
}

// Set variables expected by honoFactory
app.use(
  "*",
  secureHeaders(),
  cors({
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "OPTIONS"],
    credentials: true,
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
    origin: [localOrigin, prodOrigin],
  }),
  csrf({
    origin: [localOrigin, prodOrigin],
  }),
);
app.get("/health", (c) => {
  return c.json({ status: "ok" });
});

const reactRouterHandler = createRequestHandler(build, import.meta.env.MODE);
app.all("*", (c) => reactRouterHandler(c.req.raw));

app.onError((c) => {
  const err = c.error;
  console.error(err);

  if (err instanceof HTTPException) {
    return err.getResponse();
  }

  return c.json({ message: "Internal Server Error" }, 500);
});

/**
 * @package
 */
export default app;
