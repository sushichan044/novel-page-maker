import { restoreDraft } from "../novel/draft";
import { Workspace, WorkspaceFallback } from "../novel/Workspace";
import type { Route } from "./+types/_index";

// The draft is saved in the browser, so the server can render only the fallback.
export const clientLoader = () => restoreDraft();

export function HydrateFallback() {
  return <WorkspaceFallback />;
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return <Workspace initialDraft={loaderData} />;
}
