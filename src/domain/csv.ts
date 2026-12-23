import { selectCountries } from "./analytics";
import type { CovidDataset, DateRange, Observation } from "./types";

const HEADER = "date,country,confirmed,new_confirmed,deaths,recovered,active";

function escapeCell(value: string | Observation): string {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Exports the period with the archive's own country names. Unreported values stay empty. */
export function toCsv(
  dataset: CovidDataset,
  range: DateRange,
  archiveName: string | null = null,
): string {
  const rows = [HEADER];
  for (const series of selectCountries(dataset, archiveName)) {
    for (let index = range.fromIndex; index <= range.toIndex; index += 1) {
      const cells = [
        dataset.dates[index] ?? "",
        series.archiveName,
        series.confirmed[index] ?? null,
        series.newConfirmed[index] ?? null,
        series.deaths[index] ?? null,
        series.recovered[index] ?? null,
        series.active[index] ?? null,
      ];
      rows.push(cells.map(escapeCell).join(","));
    }
  }
  return rows.join("\r\n");
}
