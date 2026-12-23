import { AVERAGE_WINDOW_DAYS } from "../../domain/analytics";
import type { CovidDataset, ObservationSeries } from "../../domain/types";

/** Figures of one day, for the text of a chapter. */
export interface StoryFacts {
  readonly confirmed: number;
  readonly deaths: number;
  /** Countries with at least one confirmed case. */
  readonly countries: number;
  readonly worldAverage: number;
  readonly getConfirmed: (archiveName: string) => number;
  readonly getNewCases: (archiveName: string) => number;
  readonly getAverage: (archiveName: string) => number;
}

export interface StoryData {
  readonly dayCount: number;
  /** New cases per day and country, averaged over seven days. Corrections count as zero. */
  readonly averages: ReadonlyMap<string, Float64Array>;
  /** The day of the first confirmed case per country. */
  readonly firstCases: ReadonlyMap<string, number>;
  readonly worldAverages: Float64Array;
  readonly worldConfirmed: Float64Array;
  readonly worldDeaths: Float64Array;
  /** Countries with at least one confirmed case. */
  readonly affectedCountries: Float64Array;
  /** The highest daily average that any single country has ever had. */
  readonly highestAverage: number;
  readonly getFacts: (day: number) => StoryFacts;
}

/** A running sum, because the film needs every country on every day. */
function createRunningAverage(series: ObservationSeries): Float64Array {
  const averages = new Float64Array(series.length);
  let sum = 0;
  series.forEach((value, day) => {
    sum += value ?? 0;
    if (day >= AVERAGE_WINDOW_DAYS) sum -= series[day - AVERAGE_WINDOW_DAYS] ?? 0;
    averages[day] = Math.max(0, sum / Math.min(day + 1, AVERAGE_WINDOW_DAYS));
  });
  return averages;
}

export function createStoryData({ dates, countries }: CovidDataset): StoryData {
  const dayCount = dates.length;
  const byName = new Map(countries.map((series) => [series.archiveName, series]));
  const averages = new Map(
    countries.map(({ archiveName, newConfirmed }) => [
      archiveName,
      createRunningAverage(newConfirmed),
    ]),
  );
  const firstCases = new Map(
    countries.map(({ archiveName, confirmed }) => [
      archiveName,
      confirmed.findIndex((cases) => (cases ?? 0) > 0),
    ]),
  );
  const worldAverages = new Float64Array(dayCount);
  let highestAverage = 0;
  for (const values of averages.values()) {
    values.forEach((value, day) => {
      worldAverages[day] = (worldAverages[day] ?? 0) + value;
      highestAverage = Math.max(highestAverage, value);
    });
  }

  const worldConfirmed = new Float64Array(dayCount);
  const worldDeaths = new Float64Array(dayCount);
  const affectedCountries = new Float64Array(dayCount);
  for (const { confirmed, deaths } of countries) {
    for (let day = 0; day < dayCount; day += 1) {
      const cases = confirmed[day] ?? 0;
      worldConfirmed[day] = (worldConfirmed[day] ?? 0) + cases;
      worldDeaths[day] = (worldDeaths[day] ?? 0) + (deaths[day] ?? 0);
      if (cases > 0) affectedCountries[day] = (affectedCountries[day] ?? 0) + 1;
    }
  }

  return {
    dayCount,
    averages,
    firstCases,
    worldAverages,
    worldConfirmed,
    worldDeaths,
    affectedCountries,
    highestAverage,
    getFacts: (day) => ({
      confirmed: worldConfirmed[day] ?? 0,
      deaths: worldDeaths[day] ?? 0,
      countries: affectedCountries[day] ?? 0,
      worldAverage: worldAverages[day] ?? 0,
      getConfirmed: (name) => byName.get(name)?.confirmed[day] ?? 0,
      getNewCases: (name) => byName.get(name)?.newConfirmed[day] ?? 0,
      getAverage: (name) => averages.get(name)?.[day] ?? 0,
    }),
  };
}

/** The value between two days, so that the film does not jump from day to day. */
export function interpolateDay(values: ArrayLike<number>, day: number): number {
  const before = Math.floor(day);
  const start = values[before] ?? 0;
  const end = values[before + 1] ?? start;
  return start + (end - start) * (day - before);
}
