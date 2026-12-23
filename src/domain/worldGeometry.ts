import { geoArea, geoCentroid } from "d3-geo";
import type { Geometry, Polygon } from "geojson";
import { feature, mesh } from "topojson-client";
import worldAtlas from "world-atlas/countries-110m.json";
import { findCountryByMapId, type Country } from "./countries";

export type LonLat = readonly [longitude: number, latitude: number];

export interface WorldShape {
  readonly key: string;
  readonly name: string;
  readonly geometry: Geometry;
  readonly center: LonLat;
  /** Missing for areas that the archive does not report on their own. */
  readonly country: Country | undefined;
}

/** Overseas territories would pull the centre into the ocean, so only the largest part counts. */
function largestPart(geometry: Geometry): Geometry {
  if (geometry.type !== "MultiPolygon") return geometry;
  const parts = geometry.coordinates.map((coordinates): Polygon => ({
    type: "Polygon",
    coordinates,
  }));
  return parts.reduce((largest, part) => (geoArea(part) > geoArea(largest) ? part : largest));
}

/** Every border and coast once, although two countries share it. */
export const WORLD_BORDERS = mesh(worldAtlas, worldAtlas.objects.countries);

export const WORLD_SHAPES: readonly WorldShape[] = feature(
  worldAtlas,
  worldAtlas.objects.countries,
).features.map(({ id, properties, geometry }) => {
  const key = String(id ?? properties.name);
  const country = findCountryByMapId(key);
  return {
    key,
    name: country?.label ?? properties.name,
    geometry,
    center: geoCentroid(largestPart(geometry)),
    country,
  };
});
