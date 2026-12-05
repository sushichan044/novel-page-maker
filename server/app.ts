import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { logger } from "hono/logger";
import { secureHeaders } from "hono/secure-headers";
import { createRequestHandler } from "react-router";
// oxlint-disable-next-line typescript/ban-ts-comment, typescript/prefer-ts-expect-error
// @ts-ignore virtual module provided by React Router at build time
import * as build from "virtual:react-router/server-build";

const app = new Hono<{ Bindings: Cloudflare.Env }>();

if (import.meta.env.DEV) {
  app.use("*", logger());
}

app.use("*", secureHeaders());
app.get("/health", (c) => c.json({ status: "ok" }));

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
