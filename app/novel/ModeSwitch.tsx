import Eye from "~icons/lucide/eye";
import Pencil from "~icons/lucide/pencil";

import type { WorkspaceMode } from "./WorkspaceFrame";

type ModeSwitchProps = Readonly<{
  mode: WorkspaceMode;
  onChange: (mode: WorkspaceMode) => void;
}>;

/**
 * Narrow screens show one pane at a time. The button opens the other one.
 */
export function ModeSwitch({ mode, onChange }: ModeSwitchProps) {
  const [next, label, Icon] =
    mode === "edit"
      ? (["preview", "プレビュー", Eye] as const)
      : (["edit", "編集", Pencil] as const);

  return (
    <button
      aria-label={label}
      className="novel-mode-switch"
      data-tip={label}
      type="button"
      onClick={() => {
        onChange(next);
      }}
    >
      <Icon aria-hidden="true" />
    </button>
  );
}
