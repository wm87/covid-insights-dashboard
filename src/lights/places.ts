import type { Geometry, Position } from "geojson";
import type { LonLat } from "../domain/types";
import { WORLD_SHAPES } from "../domain/worldGeometry";

/** A country as a stack of flat strips. All of every strip lies inside the outline. */
export interface Strips {
  readonly height: number;
  readonly latitudes: readonly number[];
  readonly starts: readonly number[];
  readonly ends: readonly number[];
  /** The surface up to and including each strip, so that a random place is quickly found. */
  readonly surfaces: readonly number[];
}

const LARGEST_STRIP = 0.4;
/** Even the smallest country on the map gets this many strips. */
const FEWEST_STRIPS = 12;
/** Half the width of the patch of light for countries without an outline. */
const PATCH_SIZE = 0.7;

/** Centres of the countries that are too small for the outlines. They come from the archive. */
const SMALL_COUNTRIES: ReadonlyMap<string, LonLat> = new Map([
  ["Andorra", [1.5, 42.5]],
  ["Antigua and Barbuda", [-61.8, 17.1]],
  ["Bahrain", [50.5, 26]],
  ["Barbados", [-59.5, 13.2]],
  ["Cabo Verde", [-23, 16.5]],
  ["Comoros", [43.3, -11.6]],
  ["Dominica", [-61.4, 15.4]],
  ["Grenada", [-61.7, 12.1]],
  ["Holy See", [12.5, 41.9]],
  ["Kiribati", [-168.7, -3.4]],
  ["Liechtenstein", [9.6, 47.1]],
  ["Maldives", [73.2, 3.2]],
  ["Malta", [14.4, 35.9]],
  ["Marshall Islands", [171.2, 7.1]],
  ["Mauritius", [57.6, -20.3]],
  ["Micronesia", [150.6, 7.4]],
  ["Monaco", [7.4, 43.7]],
  ["Nauru", [166.9, -0.5]],
  ["Palau", [134.6, 7.5]],
  ["Saint Kitts and Nevis", [-62.8, 17.4]],
  ["Saint Lucia", [-61, 13.9]],
  ["Saint Vincent and the Grenadines", [-61.3, 13]],
  ["Samoa", [-172.1, -13.8]],
  ["San Marino", [12.5, 43.9]],
  ["Sao Tome and Principe", [6.6, 0.2]],
  ["Seychelles", [55.5, -4.7]],
  ["Singapore", [103.8, 1.3]],
  ["Tonga", [-175.2, -21.2]],
  ["Tuvalu", [177.6, -7.1]],
]);

function getRings(geometry: Geometry): readonly Position[][] {
  if (geometry.type === "Polygon") return geometry.coordinates;
  return geometry.type === "MultiPolygon" ? geometry.coordinates.flat() : [];
}

/**
 * Lets outlines continue past 180 degrees instead of jumping to the other end of the map. The edge
 * along the South Pole is no jump, it closes Antarctica.
 */
function unwrap(ring: readonly Position[]): Position[] {
  let turns = 0;
  return ring.map(([longitude = 0, latitude = 0], index) => {
    const step = longitude - (ring[index - 1]?.[0] ?? longitude);
    if (Math.abs(step) > 180 && latitude > -89) turns -= Math.sign(step);
    return [longitude + turns * 360, latitude];
  });
}

const toLongitude = (degrees: number) => ((degrees + 540) % 360) - 180;

/** Where a line of latitude enters and leaves the outline, from west to east. */
function getCrossings(rings: readonly Position[][], latitude: number): number[] {
  const crossings: number[] = [];
  for (const ring of rings) {
    for (let index = 1; index < ring.length; index += 1) {
      const [x1 = 0, y1 = 0] = ring[index - 1] ?? [];
      const [x2 = 0, y2 = 0] = ring[index] ?? [];
      if (y1 <= latitude === y2 <= latitude) continue;
      crossings.push(x1 + ((latitude - y1) / (y2 - y1)) * (x2 - x1));
    }
  }
  return crossings.sort((a, b) => a - b);
}

export function createStrips(geometry: Geometry): Strips {
  const rings = getRings(geometry).map(unwrap);
  const heights = rings.flat().map(([, latitude = 0]) => latitude);
  const south = heights.reduce((lowest, value) => Math.min(lowest, value), 90);
  const north = heights.reduce((highest, value) => Math.max(highest, value), -90);
  const height = Math.min(LARGEST_STRIP, (north - south) / FEWEST_STRIPS);
  const latitudes: number[] = [];
  const starts: number[] = [];
  const ends: number[] = [];
  const surfaces: number[] = [];
  let surface = 0;
  for (let latitude = south + height / 2; latitude < north; latitude += height) {
    const crossings = getCrossings(rings, latitude);
    for (let index = 0; index + 1 < crossings.length; index += 2) {
      const start = crossings[index] ?? 0;
      const end = crossings[index + 1] ?? 0;
      // Circles of latitude get shorter towards the poles.
      surface += (end - start) * Math.cos((latitude * Math.PI) / 180);
      latitudes.push(latitude);
      starts.push(start);
      ends.push(end);
      surfaces.push(surface);
    }
  }
  return { height, latitudes, starts, ends, surfaces };
}

function createPatch([longitude, latitude]: LonLat): Strips {
  const [west, east] = [longitude - PATCH_SIZE, longitude + PATCH_SIZE];
  const [south, north] = [latitude - PATCH_SIZE, latitude + PATCH_SIZE];
  const outline = [
    [west, south],
    [east, south],
    [east, north],
    [west, north],
    [west, south],
  ];
  return createStrips({ type: "Polygon", coordinates: [outline] });
}

/** Finds a place inside the strips for two random numbers between 0 and 1. */
export function pickPlace(strips: Strips, across: number, along: number): LonLat {
  const { surfaces, starts, ends, latitudes, height } = strips;
  const target = across * (surfaces.at(-1) ?? 0);
  let low = 0;
  let high = surfaces.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((surfaces[middle] ?? 0) < target) low = middle + 1;
    else high = middle;
  }
  const before = low === 0 ? 0 : (surfaces[low - 1] ?? 0);
  const share = (target - before) / ((surfaces[low] ?? 1) - before || 1);
  const start = starts[low] ?? 0;
  return [
    toLongitude(start + ((ends[low] ?? 0) - start) * share),
    (latitudes[low] ?? 0) + (along - 0.5) * height,
  ];
}

const SHAPE_STRIPS = WORLD_SHAPES.map(({ geometry, country }) => ({
  country: country?.archiveName ?? null,
  strips: createStrips(geometry),
}));

const PLACES: ReadonlyMap<string, Strips> = new Map([
  ...SHAPE_STRIPS.flatMap(({ country, strips }) =>
    country === null ? [] : [[country, strips] as const],
  ),
  ...[...SMALL_COUNTRIES].map(([name, center]) => [name, createPatch(center)] as const),
]);

/** Missing for ships and sports events, which have no place on the map. */
export const findPlace = (archiveName: string): Strips | undefined => PLACES.get(archiveName);

const CELLS_PER_DEGREE = 2;
const COLUMNS = 360 * CELLS_PER_DEGREE;
const ROWS = 180 * CELLS_PER_DEGREE;
const OCEAN = -1;

/** The shape under every half degree of the earth. Much quicker than testing outlines. */
const CELLS = (() => {
  const cells = new Int16Array(COLUMNS * ROWS).fill(OCEAN);
  SHAPE_STRIPS.forEach(({ strips }, shape) => {
    strips.latitudes.forEach((latitude, index) => {
      const row = Math.min(ROWS - 1, Math.floor((latitude + 90) * CELLS_PER_DEGREE));
      const first = Math.floor(((strips.starts[index] ?? 0) + 180) * CELLS_PER_DEGREE);
      const last = Math.floor(((strips.ends[index] ?? 0) + 180) * CELLS_PER_DEGREE);
      for (let column = first; column <= last; column += 1) {
        cells[row * COLUMNS + ((column + COLUMNS) % COLUMNS)] = shape;
      }
    });
  });
  return cells;
})();

function getShapeAt([longitude, latitude]: LonLat): (typeof SHAPE_STRIPS)[number] | undefined {
  const column = Math.floor((toLongitude(longitude) + 180) * CELLS_PER_DEGREE);
  const row = Math.floor((latitude + 90) * CELLS_PER_DEGREE);
  return SHAPE_STRIPS[CELLS[row * COLUMNS + column] ?? OCEAN];
}

/** The country at a place, by its name in the archive. */
export const getCountryAt = (place: LonLat): string | null => getShapeAt(place)?.country ?? null;

const DOT_DISTANCE = 0.8;

export interface LandDot {
  readonly place: LonLat;
  readonly country: string | null;
}

/** Evenly spread dots that show the continents before any light is on. */
export function createLandDots(): readonly LandDot[] {
  const dots: LandDot[] = [];
  for (let latitude = -84; latitude < 84; latitude += DOT_DISTANCE) {
    const step = DOT_DISTANCE / Math.cos((latitude * Math.PI) / 180);
    for (let longitude = -180; longitude < 180; longitude += step) {
      const shape = getShapeAt([longitude, latitude]);
      if (shape) dots.push({ place: [longitude, latitude], country: shape.country });
    }
  }
  return dots;
}
