import type { ManuscriptDiagnostic } from "@sushichan044/kg-core";
import { useEffect, useState } from "react";

const viewportMargin = 8;
const tooltipMaxWidth = 304;
const tooltipGap = 6;
/**
 * Below this distance from the viewport bottom, the tooltip opens upward.
 */
const tooltipFlipThreshold = 110;

type LintTarget = Readonly<{
  id: string;
  position: Readonly<{ left: number; top?: number; bottom?: number }>;
}>;

export function lintTarget(event: Event): LintTarget | null {
  if (!(event.target instanceof Element)) return null;
  const marker = event.target.closest<HTMLElement>("[data-lint-id]");
  const id = marker?.dataset["lintId"];
  if (marker === null || id === undefined) return null;
  const bounds = marker.getBoundingClientRect();
  const { innerWidth, innerHeight } = window;
  const width = Math.min(tooltipMaxWidth, innerWidth - viewportMargin * 2);
  return {
    id,
    position: {
      left: Math.max(viewportMargin, Math.min(bounds.left, innerWidth - width - viewportMargin)),
      ...(bounds.bottom > innerHeight - tooltipFlipThreshold
        ? { bottom: innerHeight - bounds.top + tooltipGap }
        : { top: bounds.bottom + tooltipGap }),
    },
  };
}

/**
 * Tracks the diagnostic marker under the pointer and renders its message. The tooltip closes on
 * scroll, resize and Escape.
 */
export function useLintTooltip(diagnostics: readonly ManuscriptDiagnostic[]) {
  const [target, setTarget] = useState<LintTarget | null>(null);
  const diagnostic = diagnostics.find(({ id }) => id === target?.id);

  useEffect(() => {
    if (diagnostic === undefined) return;
    const clear = () => {
      setTarget(null);
    };
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") clear();
    };
    window.addEventListener("scroll", clear, true);
    window.addEventListener("resize", clear);
    window.addEventListener("keydown", dismiss);
    return () => {
      window.removeEventListener("scroll", clear, true);
      window.removeEventListener("resize", clear);
      window.removeEventListener("keydown", dismiss);
    };
  }, [diagnostic]);

  const tooltip =
    target && diagnostic ? (
      <div className="novel-lint-tooltip" role="tooltip" style={target.position}>
        {diagnostic.message}
      </div>
    ) : null;

  return { setTarget, tooltip };
}
