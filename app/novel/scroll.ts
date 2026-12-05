import { useEffect } from "react";
import type { RefObject } from "react";

const storageKey = "novel-page-maker:editor-scroll:v1";

function read(): number {
  try {
    const value = Number(sessionStorage.getItem(storageKey));
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

function write(top: number) {
  try {
    sessionStorage.setItem(storageKey, String(top));
  } catch {
    // The scroll position is optional; ignore storage failures.
  }
}

/**
 * Keep the scroll position of `target` across reloads of the same tab.
 */
export function useScrollRestoration(target: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const element = target.current;
    if (!enabled || element === null) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const save = () => {
      write(element.scrollTop);
    };
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(save, 250);
    };

    // Line heights change when fonts load, so restore after they are ready.
    void document.fonts.ready.then(() => {
      if (cancelled) return;
      element.scrollTop = read();
      element.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("pagehide", save);
    });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      element.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", save);
    };
  }, [enabled, target]);
}
