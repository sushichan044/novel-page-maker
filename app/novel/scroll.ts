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
 * A ref callback that keeps the scroll position of the element across reloads of the same tab.
 */
export function keepScrollPosition(element: HTMLElement) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new AbortController();
  const save = () => {
    write(element.scrollTop);
  };
  const onScroll = () => {
    clearTimeout(timer);
    timer = setTimeout(save, 250);
  };

  // Line heights change when fonts load, so restore after they are ready.
  void document.fonts.ready.then(() => {
    if (listeners.signal.aborted) return;
    element.scrollTop = read();
    element.addEventListener("scroll", onScroll, { passive: true, signal: listeners.signal });
    window.addEventListener("pagehide", save, { signal: listeners.signal });
  });

  return () => {
    clearTimeout(timer);
    listeners.abort();
  };
}
