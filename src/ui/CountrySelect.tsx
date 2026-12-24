import { COUNTRIES } from "../domain/countries";

const OPTIONS = COUNTRIES.toSorted((left, right) => left.label.localeCompare(right.label, "de"));

interface CountrySelectProps {
  readonly value: string | null;
  readonly isDisabled: boolean;
  readonly onChange: (code: string | null) => void;
}

export function CountrySelect({ value, isDisabled, onChange }: CountrySelectProps) {
  return (
    <label className="field field-wide">
      <span>Land</span>
      <select
        disabled={isDisabled}
        onChange={({ target }) => {
          onChange(target.value || null);
        }}
        value={value ?? ""}
      >
        <option value="">Weltweit</option>
        {OPTIONS.map(({ code, label }) => (
          <option key={code} value={code}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
