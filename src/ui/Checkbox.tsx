import type { ReactNode } from "react";

interface CheckboxProps {
  readonly children: ReactNode;
  readonly isChecked: boolean;
  readonly isDisabled?: boolean;
  readonly onChange: (isChecked: boolean) => void;
}

export function Checkbox({ children, isChecked, isDisabled = false, onChange }: CheckboxProps) {
  return (
    <label className="checkbox">
      <input
        checked={isChecked}
        disabled={isDisabled}
        onChange={({ target }) => {
          onChange(target.checked);
        }}
        type="checkbox"
      />
      <span>{children}</span>
    </label>
  );
}
