import { Download } from "lucide-react";
import { COUNTRIES, type Country } from "../domain/countries";
import { toCsv } from "../domain/csv";
import { METRIC_INFO } from "../domain/metrics";
import { METRICS, type CovidDataset, type DateRange } from "../domain/types";
import { downloadCsv } from "../lib/downloadCsv";
import { DateField } from "./DateField";
import type { DashboardState } from "./dashboardState";
import type { UpdateDashboard } from "./useDashboardState";

interface FilterBarProps {
  readonly dataset: CovidDataset | null;
  readonly state: DashboardState;
  readonly range: DateRange | null;
  readonly country: Country | null;
  readonly update: UpdateDashboard;
}

const COUNTRY_OPTIONS = COUNTRIES.toSorted((left, right) =>
  left.label.localeCompare(right.label, "de"),
);

export function FilterBar({ dataset, state, range, country, update }: FilterBarProps) {
  const isDisabled = dataset === null;
  const firstDate = dataset?.dates[0] ?? "";
  const lastDate = dataset?.dates.at(-1) ?? "";

  const exportCsv = () => {
    if (!dataset || !range) return;
    const scope = country?.code.toLowerCase() ?? "welt";
    downloadCsv(
      `covid-insights-${scope}-${range.from}-${range.to}.csv`,
      toCsv(dataset, range, country?.archiveName),
    );
  };

  return (
    <search aria-label="Daten filtern" className="filter-bar">
      <label className="field field-wide">
        <span>Land</span>
        <select
          disabled={isDisabled}
          onChange={({ target }) => {
            update({ country: target.value || null });
          }}
          value={state.country ?? ""}
        >
          <option value="">Weltweit</option>
          {COUNTRY_OPTIONS.map(({ code, label }) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="field field-wide">
        <span>Kennzahl</span>
        <select
          disabled={isDisabled}
          onChange={({ target }) => {
            const metric = METRICS.find((option) => option === target.value);
            if (metric) update({ metric });
          }}
          value={state.metric}
        >
          {METRICS.map((metric) => (
            <option key={metric} value={metric}>
              {METRIC_INFO[metric].label}
            </option>
          ))}
        </select>
      </label>
      <DateField
        isDisabled={isDisabled}
        label="Von"
        max={range?.to ?? lastDate}
        min={firstDate}
        onCommit={(from) => {
          update({ from: from === firstDate ? null : from });
        }}
        value={range?.from ?? ""}
      />
      <DateField
        isDisabled={isDisabled}
        label="Bis"
        max={lastDate}
        min={range?.from ?? firstDate}
        onCommit={(to) => {
          update({ to: to === lastDate ? null : to });
        }}
        value={range?.to ?? ""}
      />
      <button className="button" disabled={isDisabled} onClick={exportCsv} type="button">
        <Download aria-hidden size={16} />
        Als CSV exportieren
      </button>
    </search>
  );
}
