import Papa from "papaparse";
import type { CovidDataset, CountrySeries, Metric } from "../types";

const DATA_ROOT =
  "https://raw.githubusercontent.com/CSSEGISandData/COVID-19/master/csse_covid_19_data/csse_covid_19_time_series";

const DATA_URLS: Record<Exclude<Metric, "active" | "newConfirmed">, string> = {
  confirmed: `${DATA_ROOT}/time_series_covid19_confirmed_global.csv`,
  deaths: `${DATA_ROOT}/time_series_covid19_deaths_global.csv`,
  recovered: `${DATA_ROOT}/time_series_covid19_recovered_global.csv`,
};

type CsvRow = Record<string, string | number | undefined>;

function parseDateHeader(header: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(header);
  if (!match) return null;

  const month = Number(match[1]);
  const day = Number(match[2]);
  const rawYear = Number(match[3]);
  const year = rawYear < 100 ? 2000 + rawYear : rawYear;
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return parsed.toISOString().slice(0, 10);
}

async function fetchRows(url: string, signal: AbortSignal): Promise<CsvRow[]> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Datenquelle nicht erreichbar (HTTP ${response.status}).`);
  }

  const csv = await response.text();
  const result = Papa.parse<CsvRow>(csv, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
  });

  const parseError = result.errors[0];
  if (parseError) {
    throw new Error(`CSV-Daten konnten nicht gelesen werden: ${parseError.message}`);
  }
  if (result.data.length === 0) {
    throw new Error("Die Datenquelle hat keine Zeitreihendaten zurückgegeben.");
  }

  return result.data;
}

function getDateColumns(rows: CsvRow[]): Array<{ header: string; date: string }> {
  return Object.keys(rows[0] ?? {})
    .map((header) => ({ header, date: parseDateHeader(header) }))
    .filter((column): column is { header: string; date: string } =>
      Boolean(column.date),
    )
    .sort((left, right) => left.date.localeCompare(right.date));
}

function aggregateRows(
  rows: CsvRow[],
  dateColumns: Array<{ header: string; date: string }>,
): Map<string, number[]> {
  const countries = new Map<string, number[]>();

  for (const row of rows) {
    const country = String(row["Country/Region"] ?? "").trim();
    if (!country) continue;

    let totals = countries.get(country);
    if (!totals) {
      totals = Array.from({ length: dateColumns.length }, () => 0);
      countries.set(country, totals);
    }

    dateColumns.forEach(({ header }, index) => {
      const value = Number(row[header] ?? 0);
      if (Number.isFinite(value)) totals[index] += value;
    });
  }

  return countries;
}

export function dailyChangesFromCumulative(values: number[]): number[] {
  return values.map((value, index) =>
    index === 0 ? 0 : value - (values[index - 1] ?? 0),
  );
}

export async function loadCovidDataset(signal: AbortSignal): Promise<CovidDataset> {
  const metricFiles = await Promise.all(
    (["confirmed", "deaths", "recovered"] as const).map(async (metric) => ({
      metric,
      rows: await fetchRows(DATA_URLS[metric], signal),
    })),
  );
  const dateColumns = getDateColumns(metricFiles[0].rows);
  if (dateColumns.length === 0) {
    throw new Error("Die CSV-Datei enthält keine erkennbaren Datumsangaben.");
  }

  const dateLookup = new Map(dateColumns.map(({ date }, index) => [date, index]));
  const countryNames = new Set<string>();
  const seriesByMetric = new Map<Metric, Map<string, number[]>>();

  for (const { metric, rows } of metricFiles) {
    const metricColumns = getDateColumns(rows);
    const aggregated = aggregateRows(rows, metricColumns);
    const aligned = new Map<string, number[]>();

    aggregated.forEach((values, country) => {
      const valuesByDate = new Map(
        metricColumns.map(({ date }, index) => [date, values[index]]),
      );
      aligned.set(
        country,
        dateColumns.map(({ date }) =>
          dateLookup.has(date) ? (valuesByDate.get(date) ?? 0) : 0,
        ),
      );
      countryNames.add(country);
    });
    seriesByMetric.set(metric, aligned);
  }

  const countries: CountrySeries[] = [...countryNames]
    .sort((left, right) => left.localeCompare(right, "en"))
    .map((country) => {
      const confirmed =
        seriesByMetric.get("confirmed")?.get(country) ??
        Array.from({ length: dateColumns.length }, () => 0);
      const deaths =
        seriesByMetric.get("deaths")?.get(country) ??
        Array.from({ length: dateColumns.length }, () => 0);
      const recovered =
        seriesByMetric.get("recovered")?.get(country) ??
        Array.from({ length: dateColumns.length }, () => 0);
      return {
        country,
        confirmed,
        newConfirmed: dailyChangesFromCumulative(confirmed),
        deaths,
        recovered,
        active: confirmed.map((count, index) =>
          Math.max(0, count - deaths[index] - recovered[index]),
        ),
      };
    });

  return {
    dates: dateColumns.map(({ date }) => date),
    countries,
    sourceUpdatedAt: dateColumns.at(-1)?.date ?? dateColumns[0].date,
  };
}

export { parseDateHeader };
