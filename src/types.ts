export const METRICS = [
  "confirmed",
  "newConfirmed",
  "deaths",
  "recovered",
  "active",
] as const;

export type Metric = (typeof METRICS)[number];
export type View =
  | "overview"
  | "trends"
  | "heatmap"
  | "map"
  | "countries"
  | "sources";

export interface CountrySeries {
  country: string;
  confirmed: number[];
  newConfirmed: number[];
  deaths: number[];
  recovered: number[];
  active: number[];
}

export interface CovidDataset {
  dates: string[];
  countries: CountrySeries[];
  sourceUpdatedAt: string;
}

export interface TrendPoint {
  date: string;
  value: number;
  average?: number;
}
