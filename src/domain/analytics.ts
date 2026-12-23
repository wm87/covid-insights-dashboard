import { findCountryByArchiveName, type Continent } from "./countries";
import type {
  CountrySeries,
  CovidDataset,
  DateRange,
  Metric,
  Observation,
  ObservationSeries,
} from "./types";

export const AVERAGE_WINDOW_DAYS = 7;

export interface TrendPoint {
  readonly date: string;
  readonly value: Observation;
  readonly average: Observation;
}

export interface ComparisonGroup {
  readonly key: string;
  readonly countries: readonly CountrySeries[];
}

export interface ComparisonPoint {
  readonly date: string;
  readonly values: Readonly<Record<string, Observation>>;
}

export interface RankedCountry {
  readonly archiveName: string;
  readonly rank: number;
  readonly value: number;
}

/** Fits a requested period to the archive, so that no view ever works with an unknown date. */
export function resolveDateRange(
  dates: readonly string[],
  from: string | null,
  to: string | null,
): DateRange {
  const lastIndex = dates.length - 1;
  const lastOnOrBefore = (date: string) => dates.findLastIndex((entry) => entry <= date);
  const toIndex = to === null ? lastIndex : Math.max(0, lastOnOrBefore(to));
  const fromIndex = from === null ? 0 : Math.min(toIndex, Math.max(0, lastOnOrBefore(from)));
  return { from: dates[fromIndex] ?? "", to: dates[toIndex] ?? "", fromIndex, toIndex };
}

/** Adds up what was reported. The sum is only unknown when nobody reported anything. */
export function sumReported(values: Iterable<Observation>): Observation {
  let sum: Observation = null;
  for (const value of values) if (value !== null) sum = (sum ?? 0) + value;
  return sum;
}

function valueAt(countries: readonly CountrySeries[], metric: Metric, index: number): Observation {
  return sumReported(countries.map((series) => series[metric][index] ?? null));
}

function seriesBetween(
  countries: readonly CountrySeries[],
  metric: Metric,
  fromIndex: number,
  toIndex: number,
): Observation[] {
  return Array.from({ length: toIndex - fromIndex + 1 }, (_, offset) =>
    valueAt(countries, metric, fromIndex + offset),
  );
}

export function trailingAverage(values: ObservationSeries, windowSize: number): Observation[] {
  return values.map((value, index) => {
    if (value === null) return null;
    const reported = values
      .slice(Math.max(0, index - windowSize + 1), index + 1)
      .filter((entry) => entry !== null);
    return reported.reduce((sum, entry) => sum + entry, 0) / reported.length;
  });
}

/** Averages with the days before the period, so its first days are not distorted. */
function averageBetween(
  countries: readonly CountrySeries[],
  metric: Metric,
  { fromIndex, toIndex }: DateRange,
): Observation[] {
  const lookBack = Math.min(fromIndex, AVERAGE_WINDOW_DAYS - 1);
  const values = seriesBetween(countries, metric, fromIndex - lookBack, toIndex);
  return trailingAverage(values, AVERAGE_WINDOW_DAYS).slice(lookBack);
}

/** All countries for `null`, otherwise the one with that archive name. */
export function selectCountries(
  dataset: CovidDataset,
  archiveName: string | null,
): readonly CountrySeries[] {
  return archiveName === null
    ? dataset.countries
    : dataset.countries.filter((series) => series.archiveName === archiveName);
}

export function getValueAt(
  dataset: CovidDataset,
  metric: Metric,
  index: number,
  archiveName: string | null = null,
): Observation {
  return valueAt(selectCountries(dataset, archiveName), metric, index);
}

export function getLastReport(
  dataset: CovidDataset,
  metric: Metric,
  toIndex: number,
  archiveName: string | null = null,
): { readonly date: string; readonly value: number } | null {
  const countries = selectCountries(dataset, archiveName);
  for (let index = toIndex; index >= 0; index -= 1) {
    const value = valueAt(countries, metric, index);
    const date = dataset.dates[index];
    if (value !== null && date !== undefined) return value > 0 ? { date, value } : null;
  }
  return null;
}

export function getTrend(
  dataset: CovidDataset,
  metric: Metric,
  range: DateRange,
  archiveName: string | null = null,
): TrendPoint[] {
  const countries = selectCountries(dataset, archiveName);
  const averages = averageBetween(countries, metric, range);
  return seriesBetween(countries, metric, range.fromIndex, range.toIndex).map((value, offset) => ({
    date: dataset.dates[range.fromIndex + offset] ?? "",
    value,
    average: averages[offset] ?? null,
  }));
}

export function groupByContinent(
  dataset: CovidDataset,
  continents: readonly Continent[],
): ComparisonGroup[] {
  const byContinent = Map.groupBy(
    dataset.countries,
    (series) => findCountryByArchiveName(series.archiveName)?.continent ?? "Other",
  );
  return continents.flatMap((continent) => {
    const countries = byContinent.get(continent);
    return countries ? [{ key: continent, countries }] : [];
  });
}

export function getComparison(
  dataset: CovidDataset,
  metric: Metric,
  range: DateRange,
  groups: readonly ComparisonGroup[],
  useAverage: boolean,
): ComparisonPoint[] {
  const columns = groups.map(({ key, countries }) => ({
    key,
    values: useAverage
      ? averageBetween(countries, metric, range)
      : seriesBetween(countries, metric, range.fromIndex, range.toIndex),
  }));
  return dataset.dates.slice(range.fromIndex, range.toIndex + 1).map((date, offset) => ({
    date,
    values: Object.fromEntries(columns.map(({ key, values }) => [key, values[offset] ?? null])),
  }));
}

/** Countries without a report are left out, because an unknown value has no rank. */
export function rankCountries(
  dataset: CovidDataset,
  metric: Metric,
  index: number,
): RankedCountry[] {
  return dataset.countries
    .flatMap(({ archiveName, [metric]: series }) => {
      const value = series[index] ?? null;
      return value === null ? [] : [{ archiveName, value }];
    })
    .sort((left, right) => right.value - left.value)
    .map((entry, position) => ({ ...entry, rank: position + 1 }));
}

/** The last day of every month in the period, plus its final day. */
export function getMonthEnds(dates: readonly string[], range: DateRange): number[] {
  const indexes: number[] = [];
  for (let index = range.fromIndex; index <= range.toIndex; index += 1) {
    const isLastOfMonth = dates[index]?.slice(0, 7) !== dates[index + 1]?.slice(0, 7);
    if (isLastOfMonth || index === range.toIndex) indexes.push(index);
  }
  return indexes;
}
