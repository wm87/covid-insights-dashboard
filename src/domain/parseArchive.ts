import Papa from "papaparse";
import { ArchiveError } from "./ArchiveError";
import type { CountrySeries, CovidDataset, Observation, ObservationSeries } from "./types";

export interface CumulativeTable {
  readonly dates: readonly string[];
  readonly byCountry: ReadonlyMap<string, readonly number[]>;
}

const COUNTRY_COLUMN = "Country/Region";

/** Converts the archive's `M/D/YY` headers to ISO dates. Returns `null` for anything else. */
export function parseDateHeader(header: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(header);
  if (!match) return null;

  const month = Number(match[1]);
  const day = Number(match[2]);
  const rawYear = Number(match[3]);
  const year = rawYear < 100 ? 2000 + rawYear : rawYear;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  const isRealDate = parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;

  return isRealDate ? parsed.toISOString().slice(0, 10) : null;
}

function parseCount(cell: string, context: string): number {
  const count = Number(cell);
  if (!Number.isFinite(count)) {
    throw new ArchiveError("format", `Ungültiger Zahlenwert „${cell}“ bei ${context}.`);
  }
  return count;
}

/** Reads one time-series file and adds up the provinces of each country. */
export function parseCumulativeCsv(csv: string): CumulativeTable {
  const { data: rows } = Papa.parse<string[]>(csv, { skipEmptyLines: true });
  const [header, ...body] = rows;
  const countryColumn = header?.indexOf(COUNTRY_COLUMN) ?? -1;
  const dateColumns = (header ?? [])
    .flatMap((cell, column) => {
      const date = parseDateHeader(cell);
      return date === null ? [] : [{ column, date }];
    })
    .sort((left, right) => left.date.localeCompare(right.date));

  if (!header || countryColumn < 0 || dateColumns.length === 0 || body.length === 0) {
    throw new ArchiveError("format", "Die Datei hat nicht den erwarteten Aufbau.");
  }

  const byCountry = new Map<string, number[]>();
  for (const row of body) {
    const country = row[countryColumn]?.trim();
    if (!country || row.length !== header.length) {
      throw new ArchiveError("format", "Die Datei enthält eine unvollständige Zeile.");
    }
    const totals = byCountry.get(country) ?? new Array<number>(dateColumns.length).fill(0);
    dateColumns.forEach(({ column, date }, index) => {
      const count = parseCount(row[column] ?? "", `${country}, ${date}`);
      totals[index] = (totals[index] ?? 0) + count;
    });
    byCountry.set(country, totals);
  }

  return { dates: dateColumns.map(({ date }) => date), byCountry };
}

/** The first day has no predecessor and counts as zero. Corrections can make a day negative. */
export function toDailyChanges(cumulative: ObservationSeries): Observation[] {
  return cumulative.map((value, index) => {
    if (index === 0) return 0;
    const previous = cumulative[index - 1] ?? null;
    return value === null || previous === null ? null : value - previous;
  });
}

const findLastPositive = (series: ObservationSeries) =>
  series.findLastIndex((value) => (value ?? 0) > 0);

/**
 * The archive writes `0` once a country stops reporting recoveries. A cumulative count cannot fall
 * back to zero, so every zero after the last report is a gap. Countries that never reported any
 * recovery have a gap from their first case on.
 *
 * After `archiveEnd` nobody reported recoveries any more. From then on even the zero of a country
 * without cases is a gap, or it would pass for a worldwide sum of zero.
 */
export function markUnreportedRecoveries(
  recovered: ObservationSeries,
  confirmed: ObservationSeries,
  archiveEnd: number,
): Observation[] {
  const lastReport = findLastPositive(recovered);
  return recovered.map((value, index) => {
    const isGap = index > lastReport && (confirmed[index] ?? 0) > 0;
    return isGap || index > archiveEnd ? null : value;
  });
}

function toActive(
  confirmed: ObservationSeries,
  deaths: ObservationSeries,
  recovered: ObservationSeries,
): Observation[] {
  return confirmed.map((cases, index) => {
    const died = deaths[index] ?? null;
    const healed = recovered[index] ?? null;
    return cases === null || died === null || healed === null
      ? null
      : Math.max(0, cases - died - healed);
  });
}

function alignTo(dates: readonly string[], table: CumulativeTable, country: string): Observation[] {
  const values = table.byCountry.get(country);
  if (!values) return dates.map(() => null);
  const byDate = new Map(table.dates.map((date, index) => [date, values[index] ?? null]));
  return dates.map((date) => byDate.get(date) ?? null);
}

export function buildDataset(tables: {
  readonly confirmed: CumulativeTable;
  readonly deaths: CumulativeTable;
  readonly recovered: CumulativeTable;
}): CovidDataset {
  const { dates } = tables.confirmed;
  const names = [...tables.confirmed.byCountry.keys()];
  const reportedRecoveries = new Map(
    names.map((name) => [name, alignTo(dates, tables.recovered, name)]),
  );
  const archiveEnd = Math.max(...[...reportedRecoveries.values()].map(findLastPositive));

  const countries = names
    .sort((left, right) => left.localeCompare(right, "en"))
    .map((archiveName): CountrySeries => {
      const confirmed = alignTo(dates, tables.confirmed, archiveName);
      const deaths = alignTo(dates, tables.deaths, archiveName);
      const recovered = markUnreportedRecoveries(
        reportedRecoveries.get(archiveName) ?? [],
        confirmed,
        archiveEnd,
      );
      return {
        archiveName,
        confirmed,
        newConfirmed: toDailyChanges(confirmed),
        deaths,
        recovered,
        active: toActive(confirmed, deaths, recovered),
      };
    });

  return { dates, countries };
}
