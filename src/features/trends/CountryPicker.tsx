import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MAX_COMPARISON, toggleComparison, type ComparisonSlots } from "../../app/dashboardState";
import { COUNTRIES } from "../../domain/countries";
import { matchesSearch } from "../../lib/format";
import { Checkbox } from "../../ui/Checkbox";
import { SearchField } from "../../ui/SearchField";

interface CountryPickerProps {
  readonly slots: ComparisonSlots;
  readonly onChange: (slots: ComparisonSlots) => void;
}

const SORTED_COUNTRIES = COUNTRIES.toSorted((left, right) =>
  left.label.localeCompare(right.label, "de"),
);

export function CountryPicker({ slots, onChange }: CountryPickerProps) {
  const [query, setQuery] = useState("");
  const pickerRef = useRef<HTMLDetailsElement>(null);
  const count = slots.filter((slot) => slot !== null).length;
  const matches = SORTED_COUNTRIES.filter(({ label }) => matchesSearch(label, query));

  useEffect(() => {
    const close = (event: Event) => {
      const picker = pickerRef.current;
      if (!picker?.open) return;
      const isEscape = event instanceof KeyboardEvent && event.key === "Escape";
      const isOutside = event.type === "pointerdown" && !event.composedPath().includes(picker);
      if (isEscape || isOutside) picker.open = false;
      if (isEscape) picker.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  return (
    <details className="country-picker" ref={pickerRef}>
      <summary className="button">
        Länder wählen ({count} von {MAX_COMPARISON})
        <ChevronDown aria-hidden size={16} />
      </summary>
      <div className="country-picker-menu">
        <SearchField label="Vergleichsland suchen" onChange={setQuery} value={query} />
        <fieldset>
          <legend className="visually-hidden">Länder im Vergleich, höchstens acht</legend>
          {matches.map(({ code, label }) => {
            const isChecked = slots.includes(code);
            return (
              <Checkbox
                isChecked={isChecked}
                isDisabled={!isChecked && count >= MAX_COMPARISON}
                key={code}
                onChange={() => {
                  onChange(toggleComparison(slots, code));
                }}
              >
                {label}
              </Checkbox>
            );
          })}
          {matches.length === 0 && <p className="empty">Kein passendes Land gefunden.</p>}
        </fieldset>
      </div>
    </details>
  );
}
