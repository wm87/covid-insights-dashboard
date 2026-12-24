export type LonLat = readonly [longitude: number, latitude: number];

export const METRICS = ["confirmed", "newConfirmed", "deaths", "recovered", "active"] as const;

export type Metric = (typeof METRICS)[number];

/** `null` means the archive holds no report for that day. That is different from zero. */
export type Observation = number | null;

export type ObservationSeries = readonly Observation[];

export interface CountrySeries extends Readonly<Record<Metric, ObservationSeries>> {
  /** The literal `Country/Region` value, see `countries.ts`. */
  readonly archiveName: string;
}

export interface CovidDataset {
  /** ISO dates in ascending order. Every series has one entry per date. */
  readonly dates: readonly string[];
  readonly countries: readonly CountrySeries[];
}

export interface DateRange {
  readonly from: string;
  readonly to: string;
  readonly fromIndex: number;
  readonly toIndex: number;
}
