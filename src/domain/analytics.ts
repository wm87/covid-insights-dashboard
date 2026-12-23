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

function addReported(sum: Observation, value: Observation): Observation {
  return value === null ? sum : (sum ?? 0) + value;
}

/** Adds up what was reported. The sum is only unknown when nobody reported anything. */
export function sumReported(values: Iterable<Observation>): Observation {
  let sum: Observation = null;
  for (const value of values) sum = addReported(sum, value);
  return sum;
}

function valueAt(countries: readonly CountrySeries[], metric: Metric, index: number): Observation {
  let sum: Observation = null;
  for (const { [metric]: series } of countries) sum = addReported(sum, series[index] ?? null);
  return sum;
}

function seriesBetween(
  countries: readonly CountrySeries[],
  metric: Metric,
  fromIndex: number,
  toIndex: number,
): Observation[] {
  const sums = new Array<Observation>(toIndex - fromIndex + 1).fill(null);
  // One country after the other instead of day by day. For the whole world that is far quicker.
  for (const { [metric]: series } of countries) {
    for (let offset = 0; offset < sums.length; offset += 1) {
      sums[offset] = addReported(sums[offset] ?? null, series[fromIndex + offset] ?? null);
    }
  }
  return sums;
}

export function trailingAverage(values: ObservationSeries, windowSize: number): Observation[] {
  // Counts are whole numbers, so adding and removing them does not build up rounding errors.
  let sum = 0;
  let count = 0;
  const include = (value: Observation, sign: 1 | -1) => {
    if (value === null) return;
    sum += sign * value;
    count += sign;
  };
  return values.map((value, index) => {
    include(value, 1);
    include(values[index - windowSize] ?? null, -1);
    return value === null ? null : sum / count;
  });
}

/** Averages with the days before the period, so its first days are not distorted. */
function valuesAndAverages(
  countries: readonly CountrySeries[],
  metric: Metric,
  { fromIndex, toIndex }: DateRange,
): { readonly values: Observation[]; readonly averages: Observation[] } {
  const lookBack = Math.min(fromIndex, AVERAGE_WINDOW_DAYS - 1);
  const values = seriesBetween(countries, metric, fromIndex - lookBack, toIndex);
  const averages = trailingAverage(values, AVERAGE_WINDOW_DAYS);
  return { values: values.slice(lookBack), averages: averages.slice(lookBack) };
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
  const { values, averages } = valuesAndAverages(countries, metric, range);
  return values.map((value, offset) => ({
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
      ? valuesAndAverages(countries, metric, range).averages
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
