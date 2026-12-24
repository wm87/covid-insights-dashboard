import { geoNaturalEarth1 } from "d3-geo";
import type { LonLat } from "../domain/types";
import type { FormFrames, LightForm } from "./forms";
import type { Lights } from "./lights";
import { getCountryAt } from "./places";

interface Point {
  readonly x: number;
  readonly y: number;
}

/** What lies under the pointer: a country by its name in the archive, or a day of the wave. */
export type Picked = { readonly archiveName: string } | { readonly day: number } | null;

/** The same numbers as in the shader. */
const EYE = 5;
const TILT = 0.7;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

const mapProjection = geoNaturalEarth1().scale(1).translate([0, 0]);

/** Follows the view from the eye to the surface of the globe. */
export function findPlaceOnGlobe({ x, y }: Point, [longitude, latitude]: LonLat): LonLat | null {
  const spread = x * x + y * y;
  const a = spread + EYE * EYE;
  const root = EYE ** 4 - a * (EYE * EYE - 1);
  if (root < 0) return null;
  const way = (EYE * EYE - Math.sqrt(root)) / a;
  const [right, up, front] = [way * x, way * y, EYE - way * EYE];
  const lambda = toRadians(longitude);
  const phi = toRadians(latitude * TILT);
  const [sinPhi, cosPhi] = [Math.sin(phi), Math.cos(phi)];
  const toViewer = front * cosPhi - up * sinPhi;
  const px = -right * Math.sin(lambda) + toViewer * Math.cos(lambda);
  const py = right * Math.cos(lambda) + toViewer * Math.sin(lambda);
  const pz = up * cosPhi + front * sinPhi;
  return [toDegrees(Math.atan2(py, px)), toDegrees(Math.asin(Math.min(1, Math.max(-1, pz))))];
}

const toPicked = (archiveName: string | null | undefined): Picked =>
  archiveName ? { archiveName } : null;

export function pick(
  form: LightForm,
  point: Point,
  frames: FormFrames,
  focus: LonLat,
  { countries, dayCount }: Lights,
): Picked {
  const frame = frames[form];
  // Upwards counts as positive, as on a map.
  const local = { x: (point.x - frame.x) / frame.width, y: (frame.y - point.y) / frame.height };
  switch (form) {
    case "globe": {
      const place = findPlaceOnGlobe(local, focus);
      return place && toPicked(getCountryAt(place));
    }
    case "map": {
      const place = mapProjection.invert?.([local.x, -local.y]);
      if (!place || Math.abs(place[0]) > 180 || Math.abs(place[1]) > 90) return null;
      return toPicked(getCountryAt(place));
    }
    case "wave": {
      const isInside = local.x >= 0 && local.x < 1 && local.y >= -0.05 && local.y <= 1.3;
      return isInside ? { day: Math.floor(local.x * dayCount) } : null;
    }
    case "countries":
      return toPicked(
        countries.find(
          ({ disc, total }) =>
            total > 0 && Math.hypot(disc.x - local.x, disc.y - local.y) <= disc.radius * 1.05,
        )?.country.archiveName,
      );
    case "sea":
      return null;
  }
}
