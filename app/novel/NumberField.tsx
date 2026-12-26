import { useState } from "react";

type NumberFieldProps = Readonly<{
  label: string;
  value: number | null;
  /**
   * The range of a whole number. Without it, the value is a length.
   */
  range?: Readonly<{ min: number; max: number }>;
  /**
   * Shown while the value is `null`. An empty field means `null` only when this is given.
   */
  automatic?: string;
  onChange: (value: number | null) => void;
}>;

export function NumberField({ label, value, range, automatic, onChange }: NumberFieldProps) {
  // What the user is typing, which may not be a number yet.
  const [text, setText] = useState<string | null>(null);

  return (
    <label>
      {label}
      <input
        type="number"
        min={range?.min ?? 0}
        max={range?.max}
        step={range === undefined ? "any" : 1}
        placeholder={automatic}
        value={text ?? value ?? ""}
        onChange={(event) => {
          const { value: typed, valueAsNumber, validity } = event.currentTarget;
          setText(typed);
          if (validity.badInput) return;
          if (typed === "") {
            if (automatic !== undefined) onChange(null);
          } else if (valueAsNumber >= 0) onChange(valueAsNumber);
        }}
        onBlur={() => {
          setText(null);
        }}
      />
    </label>
  );
}
