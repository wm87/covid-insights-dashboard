import { geoGraticule10, geoNaturalEarth1, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { COUNTRIES, type Country } from "../../domain/countries";
import { WORLD_SHAPES } from "../../domain/worldGeometry";

export const MAP_WIDTH = 960;
export const MAP_HEIGHT = 480;

interface MapShape {
  readonly key: string;
  readonly name: string;
  readonly path: string;
  readonly center: readonly [x: number, y: number];
  readonly country: Country | undefined;
}

const SPHERE: GeoPermissibleObjects = { type: "Sphere" };
const projection = geoNaturalEarth1().fitExtent(
  [
    [4, 4],
    [MAP_WIDTH - 4, MAP_HEIGHT - 4],
  ],
  SPHERE,
);
const toPath = geoPath(projection).digits(1);

/** Geometry never changes, so it is projected once and reused for every date and metric. */
export const MAP_SHAPES: readonly MapShape[] = WORLD_SHAPES.map(
  ({ key, name, geometry, center: [longitude, latitude], country }) => ({
    key,
    name,
    path: toPath(geometry) ?? "",
    center: projection([longitude, latitude]) ?? [0, 0],
    country,
  }),
);
export const SPHERE_PATH = toPath(SPHERE) ?? "";
export const GRATICULE_PATH = toPath(geoGraticule10()) ?? "";
export const COUNTRIES_NOT_ON_MAP = COUNTRIES.filter(
  ({ mapId, continent }) => mapId === null && continent !== "Other",
).length;
