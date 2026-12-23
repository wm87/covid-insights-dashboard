import {
  geoArea,
  geoGraticule10,
  geoNaturalEarth1,
  geoPath,
  type GeoPermissibleObjects,
} from "d3-geo";
import type { Feature, Geometry, Polygon } from "geojson";
import { feature } from "topojson-client";
import worldAtlas from "world-atlas/countries-110m.json";
import { COUNTRIES, findCountryByMapId, type Country } from "../../domain/countries";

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

/** Overseas territories would pull the centre into the ocean, so only the largest part counts. */
function largestPart(geometry: Geometry): Geometry {
  if (geometry.type !== "MultiPolygon") return geometry;
  const parts = geometry.coordinates.map((coordinates): Polygon => ({
    type: "Polygon",
    coordinates,
  }));
  return parts.reduce((largest, part) => (geoArea(part) > geoArea(largest) ? part : largest));
}

function toShape({ id, properties, geometry }: Feature<Geometry, { name: string }>): MapShape {
  const country = findCountryByMapId(String(id ?? properties.name));
  return {
    key: String(id ?? properties.name),
    name: country?.label ?? properties.name,
    path: toPath(geometry) ?? "",
    center: toPath.centroid(largestPart(geometry)),
    country,
  };
}

/** Geometry never changes, so it is projected once and reused for every date and metric. */
export const MAP_SHAPES = feature(worldAtlas, worldAtlas.objects.countries).features.map(toShape);
export const SPHERE_PATH = toPath(SPHERE) ?? "";
export const GRATICULE_PATH = toPath(geoGraticule10()) ?? "";
export const COUNTRIES_NOT_ON_MAP = COUNTRIES.filter(
  ({ mapId, continent }) => mapId === null && continent !== "Other",
).length;
