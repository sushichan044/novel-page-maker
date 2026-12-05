import { createFactory } from "hono/factory";

type HonoConfig = {
  Bindings: Cloudflare.Env;
  Variables: Record<string, never>;
};

/**
 * @package
 */
export const honoFactory = createFactory<HonoConfig>();
