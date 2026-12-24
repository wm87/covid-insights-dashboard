import { CONTINENTS, findCountryByArchiveName, type Country } from "../domain/countries";
import type { CountrySeries, CovidDataset, ObservationSeries } from "../domain/types";
import type { LonLat } from "../domain/types";
import { WORLD_SHAPES } from "../domain/worldGeometry";
import { packDiscs, type Disc } from "./discs";
import { findPlace, pickPlace, type Strips } from "./places";

/** Stands for "never": no light of this kind goes out. */
export const NEVER = 65_535;
const AVERAGE_DAYS = 7;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const CENTERS = new Map(
  WORLD_SHAPES.flatMap(({ country, center }) => (country ? [[country.archiveName, center]] : [])),
);

export interface LightCountry {
  readonly country: Country;
  /** All lights of the country at the end of the archive. */
  readonly total: number;
  readonly center: LonLat;
  readonly disc: Disc;
  /** The day of the first confirmed case. */
  readonly firstCase: number;
}

/**
 * One light for every `unit` confirmed cases, from the first to the last. The buffers go to the
 * graphics card as they are. Lights are sorted by the day on which they appear.
 */
export interface Lights {
  readonly unit: number;
  readonly count: number;
  readonly dayCount: number;
  /** Longitude and latitude. */
  readonly places: Int16Array<ArrayBuffer>;
  /** Day and height within the wave. */
  readonly waves: Uint16Array<ArrayBuffer>;
  /** Place within the disc of the country. */
  readonly discs: Int16Array<ArrayBuffer>;
  /**
   * Day of appearance, day on which it turns white or `NEVER`, country, and how high the wave of
   * the country was when the light appeared.
   */
  readonly moments: Uint16Array<ArrayBuffer>;
  /** How many lights exist at the end of each day. */
  readonly countByDay: Uint32Array;
  /** How many of them have turned white. */
  readonly whiteByDay: Uint32Array;
  readonly countries: readonly LightCountry[];
}

/** Always the same numbers, so that nothing moves between two visits. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** The day on which each full `unit` was reached. Corrections never take a light away. */
export function getThresholdDays(series: ObservationSeries, unit: number): Uint16Array {
  const days = new Uint16Array(Math.floor((series.at(-1) ?? 0) / unit));
  let next = 0;
  series.forEach((value, day) => {
    while (next < days.length && (next + 1) * unit <= (value ?? 0)) {
      days[next] = day;
      next += 1;
    }
  });
  return days;
}

/**
 * Chooses which lights turn white: one per `unit` deaths, and never before it has appeared. It
 * starts with the last death and takes the light that appeared about two weeks earlier.
 */
export function chooseWhiteLights(
  appearances: Uint16Array,
  deathDays: Uint16Array,
  random: () => number,
): Uint16Array {
  const whiteDays = new Uint16Array(appearances.length).fill(NEVER);
  let existing = appearances.length;
  let next = appearances.length;
  for (let death = Math.min(deathDays.length, appearances.length) - 1; death >= 0; death -= 1) {
    const day = deathDays[death] ?? 0;
    while (existing > 0 && (appearances[existing - 1] ?? 0) > day) existing -= 1;
    const recent = existing - 1 - Math.floor(random() * existing * 0.04);
    const light = Math.max(death, Math.min(next - 1, recent));
    whiteDays[light] = day;
    next = light;
  }
  return whiteDays;
}

/** The average new cases of a country on every day, in proportion to its own highest wave. */
function getWaveHeights(series: ObservationSeries): Float32Array {
  const heights = new Float32Array(series.length);
  let sum = 0;
  let highest = 1;
  for (let day = 0; day < series.length; day += 1) {
    sum += (series[day] ?? 0) - (series[day - AVERAGE_DAYS] ?? 0);
    heights[day] = Math.max(0, sum);
    highest = Math.max(highest, sum);
  }
  return heights.map((height) => height / highest);
}

interface Source {
  readonly index: number;
  readonly place: Strips;
  readonly continent: number;
  readonly appearances: Uint16Array;
  readonly whiteDays: Uint16Array;
  readonly waveHeights: Float32Array;
}

function countByDay(dayCount: number, lists: readonly Uint16Array[]): Uint32Array {
  const counts = new Uint32Array(dayCount);
  for (const days of lists) {
    for (const day of days) {
      if (day < dayCount) counts[day] = (counts[day] ?? 0) + 1;
    }
  }
  for (let day = 1; day < dayCount; day += 1)
    counts[day] = (counts[day] ?? 0) + (counts[day - 1] ?? 0);
  return counts;
}

/** How many lights to work out before the page may react to something else. */
const LIGHTS_PER_STEP = 6_000;

/** Works in small steps, because hundreds of thousands of lights would otherwise block the page. */
export function* buildLights(
  { dates, countries }: CovidDataset,
  unit: number,
): Generator<undefined, Lights> {
  const random = createRandom(2020);
  const dayCount = dates.length;
  const lastDay = dayCount - 1;

  const entries = countries.flatMap((series: CountrySeries) => {
    const country = findCountryByArchiveName(series.archiveName);
    const place = findPlace(series.archiveName);
    return country && place ? [{ series, country, place }] : [];
  });
  const sources = entries.map(({ series, country, place }, index): Source => {
    const appearances = getThresholdDays(series.confirmed, unit);
    return {
      index,
      place,
      continent: CONTINENTS.indexOf(country.continent),
      appearances,
      waveHeights: getWaveHeights(series.newConfirmed),
      whiteDays: chooseWhiteLights(appearances, getThresholdDays(series.deaths, unit), random),
    };
  });
  const centers = entries.map(
    ({ series, place }): LonLat => CENTERS.get(series.archiveName) ?? pickPlace(place, 0.5, 0.5),
  );
  yield;
  const shapes = packDiscs(
    entries.map(({ series }, index) => ({
      center: centers[index] ?? [0, 0],
      value: series.confirmed.at(-1) ?? 0,
    })),
  );

  yield;

  const count = sources.reduce((sum, { appearances }) => sum + appearances.length, 0);
  const totals = countByDay(
    dayCount,
    sources.map(({ appearances }) => appearances),
  );
  // Where the lights of each day begin, which sorts them without comparing any two.
  const slots = new Uint32Array(dayCount);
  slots.set(totals.subarray(0, lastDay), 1);

  const places = new Int16Array(count * 2);
  const waves = new Uint16Array(count * 2);
  const discs = new Int16Array(count * 2);
  const moments = new Uint16Array(count * 4);
  const waveDays = new Float32Array(count);
  const bins = new Uint32Array(dayCount * CONTINENTS.length);

  let steps = 0;
  for (const { index, place, continent, appearances, whiteDays, waveHeights } of sources) {
    for (let rank = 0; rank < appearances.length; rank += 1) {
      steps += 1;
      if (steps % LIGHTS_PER_STEP === 0) yield;
      const day = appearances[rank] ?? 0;
      const slot = slots[day] ?? 0;
      slots[day] = slot + 1;

      const [longitude, latitude] = pickPlace(place, random(), random());
      places[slot * 2] = Math.round((longitude / 180) * 32_767);
      places[slot * 2 + 1] = Math.round((latitude / 90) * 32_767);

      // From the inside out in the order of appearance, like the rings of a tree.
      const distance = Math.sqrt((rank + 0.5) / appearances.length);
      discs[slot * 2] = Math.round(distance * Math.cos(rank * GOLDEN_ANGLE) * 32_767);
      discs[slot * 2 + 1] = Math.round(distance * Math.sin(rank * GOLDEN_ANGLE) * 32_767);

      moments[slot * 4] = day;
      moments[slot * 4 + 1] = whiteDays[rank] ?? NEVER;
      moments[slot * 4 + 2] = index;
      moments[slot * 4 + 3] = Math.round((waveHeights[day] ?? 0) * 65_535);

      // Spread over the following week, the wave shows the usual average over seven days.
      const delay = random() * AVERAGE_DAYS;
      const waveDay = day + delay < dayCount ? day + delay : Math.max(0, day - delay);
      waveDays[slot] = waveDay;
      const bin = Math.floor(waveDay) * CONTINENTS.length + continent;
      bins[bin] = (bins[bin] ?? 0) + 1;
    }
  }

  let highest = 1;
  const floors = new Uint32Array(bins.length);
  for (let day = 0; day < dayCount; day += 1) {
    let sum = 0;
    for (let continent = 0; continent < CONTINENTS.length; continent += 1) {
      const bin = day * CONTINENTS.length + continent;
      floors[bin] = sum;
      sum += bins[bin] ?? 0;
    }
    highest = Math.max(highest, sum);
  }
  const continents = sources.map(({ continent }) => continent);
  for (let slot = 0; slot < count; slot += 1) {
    if (slot % (LIGHTS_PER_STEP * 4) === 0) yield;
    const day = waveDays[slot] ?? 0;
    const continent = continents[moments[slot * 4 + 2] ?? 0] ?? 0;
    const bin = Math.floor(day) * CONTINENTS.length + continent;
    const height = ((floors[bin] ?? 0) + random() * (bins[bin] ?? 0)) / highest;
    waves[slot * 2] = Math.round((day / dayCount) * NEVER);
    waves[slot * 2 + 1] = Math.round(height * NEVER);
  }

  return {
    unit,
    count,
    dayCount,
    places,
    waves,
    discs,
    moments,
    countByDay: totals,
    whiteByDay: countByDay(
      dayCount,
      sources.map(({ whiteDays }) => whiteDays),
    ),
    countries: entries.map(({ series, country }, index) => ({
      country,
      total: sources[index]?.appearances.length ?? 0,
      center: centers[index] ?? [0, 0],
      disc: shapes[index] ?? { x: 0, y: 0, radius: 0 },
      firstCase: series.confirmed.findIndex((cases) => (cases ?? 0) > 0),
    })),
  };
}

/** The same in one go. */
export function createLights(dataset: CovidDataset, unit: number): Lights {
  const steps = buildLights(dataset, unit);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}
