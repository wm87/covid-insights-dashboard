import { useState } from "react";

interface DateFieldProps {
  readonly label: string;
  readonly value: string;
  readonly min: string;
  readonly max: string;
  readonly isDisabled: boolean;
  readonly onCommit: (date: string) => void;
}

/**
 * Browsers report half-typed years such as `0002-01-01`. The field keeps those to itself and only
 * passes on dates inside the allowed period. Leaving the field restores the last valid date.
 */
export function DateField({ label, value, min, max, isDisabled, onCommit }: DateFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <label className="field">
      <span>{label}</span>
      <input
        disabled={isDisabled}
        max={max}
        min={min}
        onBlur={() => {
          setDraft(null);
        }}
        onChange={({ target }) => {
          setDraft(target.value);
          if (target.value >= min && target.value <= max) onCommit(target.value);
        }}
        type="date"
        value={draft ?? value}
      />
    </label>
  );
}
