import { geoGraticule10 } from "d3-geo";
import type { Geometry, Position } from "geojson";
import type { LonLat } from "../../domain/types";
import { WORLD_BORDERS, WORLD_SHAPES } from "../../domain/worldGeometry";

/** Points on the unit sphere, three numbers each. */
type Points = Float32Array;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

function toPoints(positions: readonly Position[]): Points {
  const points = new Float32Array(positions.length * 3);
  positions.forEach(([longitude = 0, latitude = 0], index) => {
    const lambda = toRadians(longitude);
    const phi = toRadians(latitude);
    points[index * 3] = Math.cos(phi) * Math.cos(lambda);
    points[index * 3 + 1] = Math.cos(phi) * Math.sin(lambda);
    points[index * 3 + 2] = Math.sin(phi);
  });
  return points;
}

function getRings(geometry: Geometry): readonly Position[][] {
  if (geometry.type === "Polygon") return geometry.coordinates;
  return geometry.type === "MultiPolygon" ? geometry.coordinates.flat() : [];
}

/** The largest angle between the centre of a shape and any point of its outline. */
function getReach([x = 0, y = 0, z = 0]: Points, rings: readonly Points[]): number {
  let smallestCosine = 1;
  for (const ring of rings) {
    for (let index = 0; index < ring.length; index += 3) {
      const cosine =
        x * (ring[index] ?? 0) + y * (ring[index + 1] ?? 0) + z * (ring[index + 2] ?? 0);
      smallestCosine = Math.min(smallestCosine, cosine);
    }
  }
  return Math.acos(Math.max(-1, smallestCosine));
}

export const GLOBE_SHAPES = WORLD_SHAPES.map(({ geometry, center }) => {
  const rings = getRings(geometry).map(toPoints);
  const middle = toPoints([[...center]]);
  return { rings, center: middle, reach: getReach(middle, rings) };
});
export const BORDER_LINES: readonly Points[] = WORLD_BORDERS.coordinates.map(toPoints);
export const GRATICULE_LINES: readonly Points[] = geoGraticule10().coordinates.map(toPoints);

/**
 * An orthographic view, as from far away. Turning ready-made points takes a few multiplications,
 * where a map projection needs several angle functions. That keeps the globe smooth on phones.
 */
export class GlobeCamera {
  /** The last projected point: to the right and up from the centre, and towards the viewer. */
  x = 0;
  y = 0;
  depth = 0;
  private readonly axes = new Float64Array(9);

  lookAt([longitude, latitude]: LonLat): void {
    const lambda = toRadians(longitude);
    const phi = toRadians(latitude);
    const [sinLambda, cosLambda] = [Math.sin(lambda), Math.cos(lambda)];
    const [sinPhi, cosPhi] = [Math.sin(phi), Math.cos(phi)];
    this.axes.set([
      ...[-sinLambda, cosLambda, 0],
      ...[-sinPhi * cosLambda, -sinPhi * sinLambda, cosPhi],
      ...[cosPhi * cosLambda, cosPhi * sinLambda, sinPhi],
    ]);
  }

  /** Writes the result to the fields, because an object per point would keep the memory busy. */
  project(points: Points, offset: number): void {
    const { axes } = this;
    const px = points[offset] ?? 0;
    const py = points[offset + 1] ?? 0;
    const pz = points[offset + 2] ?? 0;
    this.x = (axes[0] ?? 0) * px + (axes[1] ?? 0) * py;
    this.y = (axes[3] ?? 0) * px + (axes[4] ?? 0) * py + (axes[5] ?? 0) * pz;
    this.depth = (axes[6] ?? 0) * px + (axes[7] ?? 0) * py + (axes[8] ?? 0) * pz;
  }
}
