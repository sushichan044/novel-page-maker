import Eye from "~icons/lucide/eye";
import Pencil from "~icons/lucide/pencil";

import type { WorkspaceMode } from "./WorkspaceFrame";

type ModeSwitchProps = Readonly<{
  mode: WorkspaceMode;
  onChange: (mode: WorkspaceMode) => void;
}>;

export function ModeSwitch({ mode, onChange }: ModeSwitchProps) {
  return (
    <fieldset className="novel-mobile-tools" aria-label="表示切り替え">
      <button
        aria-label="編集"
        aria-pressed={mode === "edit"}
        data-tip="編集"
        type="button"
        onClick={() => {
          onChange("edit");
        }}
      >
        <Pencil aria-hidden="true" />
      </button>
      <button
        aria-label="プレビュー"
        aria-pressed={mode === "preview"}
        data-tip="プレビュー"
        type="button"
        onClick={() => {
          onChange("preview");
        }}
      >
        <Eye aria-hidden="true" />
      </button>
    </fieldset>
  );
}
