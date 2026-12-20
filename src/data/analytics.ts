import type {
  CountrySeries,
  CovidDataset,
  Metric,
  TrendPoint,
} from "../types";
import {
  CONTINENT_NAMES,
  getContinent,
  getContinentLabel,
} from "./geography";

export interface CountryTotal {
  country: string;
  value: number;
}

export interface ComparisonPoint {
  date: string;
  values: Record<string, number>;
}

function dateIndex(dataset: CovidDataset, date: string): number {
  return dataset.dates.indexOf(date);
}

export function getTotalsAt(
  dataset: CovidDataset,
  date: string,
  country?: string,
): Record<Metric, number> {
  const index = dateIndex(dataset, date);
  const selected = country
    ? dataset.countries.filter((series) => series.country === country)
    : dataset.countries;

  return selected.reduce<Record<Metric, number>>(
    (totals, series) => {
      totals.confirmed += series.confirmed[index] ?? 0;
      totals.newConfirmed += series.newConfirmed[index] ?? 0;
      totals.deaths += series.deaths[index] ?? 0;
      totals.recovered += series.recovered[index] ?? 0;
      totals.active += series.active[index] ?? 0;
      return totals;
    },
    { confirmed: 0, newConfirmed: 0, deaths: 0, recovered: 0, active: 0 },
  );
}

export function getTrend(
  dataset: CovidDataset,
  metric: Metric,
  from: string,
  to: string,
  country?: string,
  averageWindow = 0,
): TrendPoint[] {
  const firstIndex = dateIndex(dataset, from);
  const lastIndex = dateIndex(dataset, to);
  if (firstIndex < 0 || lastIndex < firstIndex) return [];

  const selected = country
    ? dataset.countries.filter((series) => series.country === country)
    : dataset.countries;
  const points = dataset.dates.slice(firstIndex, lastIndex + 1).map((date, offset) => {
    const index = firstIndex + offset;
    const value = selected.reduce(
      (total, series) => total + (series[metric][index] ?? 0),
      0,
    );
    return { date, value };
  });

  if (averageWindow <= 1) return points;

  return points.map((point, index) => {
    const windowStart = Math.max(0, index - averageWindow + 1);
    const window = points.slice(windowStart, index + 1);
    return {
      ...point,
      average: window.reduce((sum, item) => sum + item.value, 0) / window.length,
    };
  });
}

export function getComparisonTrend(
  dataset: CovidDataset,
  metric: Metric,
  from: string,
  to: string,
  selection:
    | { groupBy: "country"; countries: string[] }
    | { groupBy: "continent" },
  averageWindow = 0,
): ComparisonPoint[] {
  const firstIndex = dateIndex(dataset, from);
  const lastIndex = dateIndex(dataset, to);
  if (firstIndex < 0 || lastIndex < firstIndex) return [];

  const groups =
    selection.groupBy === "country"
      ? selection.countries
          .map((name) => ({
            name,
            countries: dataset.countries.filter((series) => series.country === name),
          }))
          .filter((group) => group.countries.length > 0)
      : CONTINENT_NAMES.map((name) => ({
          name: getContinentLabel(name),
          countries: dataset.countries.filter(
            (series) => getContinent(series.country) === name,
          ),
        })).filter((group) => group.countries.length > 0);

  const points = dataset.dates.slice(firstIndex, lastIndex + 1).map((date, offset) => {
    const index = firstIndex + offset;
    return {
      date,
      values: Object.fromEntries(
        groups.map(({ name, countries }) => [
          name,
          countries.reduce((total, series) => total + (series[metric][index] ?? 0), 0),
        ]),
      ),
    };
  });

  if (averageWindow <= 1) return points;

  return points.map((point, index) => {
    const window = points.slice(Math.max(0, index - averageWindow + 1), index + 1);
    return {
      date: point.date,
      values: Object.fromEntries(
        groups.map(({ name }) => [
          name,
          window.reduce((sum, item) => sum + item.values[name], 0) / window.length,
        ]),
      ),
    };
  });
}

export function getCountryRanking(
  countries: CountrySeries[],
  metric: Metric,
  index: number,
  limit = 10,
): CountryTotal[] {
  return countries
    .map((series) => ({
      country: series.country,
      value: series[metric][index] ?? 0,
    }))
    .sort((left, right) => right.value - left.value)
    .slice(0, limit);
}

function escapeCsv(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(
  dataset: CovidDataset,
  from: string,
  to: string,
  country?: string,
): string {
  const firstIndex = dateIndex(dataset, from);
  const lastIndex = dateIndex(dataset, to);
  if (firstIndex < 0 || lastIndex < firstIndex) {
    throw new Error("Der gewählte Exportzeitraum ist ungültig.");
  }

  const rows = ["date,country,confirmed,new_confirmed,deaths,recovered,active"];
  const selectedCountries = country
    ? dataset.countries.filter((series) => series.country === country)
    : dataset.countries;
  selectedCountries.forEach((series) => {
    for (let index = firstIndex; index <= lastIndex; index += 1) {
      rows.push(
        [
          dataset.dates[index],
          series.country,
          series.confirmed[index] ?? 0,
          series.newConfirmed[index] ?? 0,
          series.deaths[index] ?? 0,
          series.recovered[index] ?? 0,
          series.active[index] ?? 0,
        ]
          .map(escapeCsv)
          .join(","),
      );
    }
  });
  return rows.join("\r\n");
}
