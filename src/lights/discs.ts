import type { LonLat } from "../domain/types";

export interface Disc {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

/** What part of the map the discs would fill if they lay side by side. */
const FILL = 0.3;
const GAP = 0.012;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const SEARCH_STEP = 0.016;
const LONGEST_SEARCH = 60_000;

/** The Natural Earth projection, the same as in the shader and on the world map. */
export function projectToMap([longitude, latitude]: LonLat): readonly [x: number, y: number] {
  const lambda = (longitude * Math.PI) / 180;
  const phi = (latitude * Math.PI) / 180;
  const p2 = phi * phi;
  const p4 = p2 * p2;
  return [
    lambda * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4))),
    phi * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4))),
  ];
}
export const MAP_REACH = { x: 0.8707 * Math.PI, y: 1.42239 };

/**
 * Turns countries into discs, the surface in proportion to the value. Large ones stay where they
 * are on the map, smaller ones move aside, so that everybody finds their country.
 */
export function packDiscs(
  entries: readonly { readonly center: LonLat; readonly value: number }[],
): readonly Disc[] {
  const total = entries.reduce((sum, { value }) => sum + value, 0) || 1;
  const surface = 4 * MAP_REACH.x * MAP_REACH.y * FILL;
  const order = entries
    .map(({ center, value }, index) => {
      const [x, y] = projectToMap(center);
      return { index, x, y, radius: Math.sqrt((surface * value) / total / Math.PI) };
    })
    .sort((a, b) => b.radius - a.radius);

  const discs = entries.map((): Disc => ({ x: 0, y: 0, radius: 0 }));
  const placed: Disc[] = [];
  for (const { index, x, y, radius } of order) {
    if (radius === 0) continue;
    let disc: Disc = { x, y, radius };
    const isBlocked = ({ x: left, y: top, radius: reach }: Disc) =>
      placed.some(
        (other) => Math.hypot(other.x - left, other.y - top) < other.radius + reach + GAP,
      );
    for (let step = 1; step < LONGEST_SEARCH && isBlocked(disc); step += 1) {
      const distance = SEARCH_STEP * Math.sqrt(step);
      const angle = step * GOLDEN_ANGLE;
      disc = { x: x + distance * Math.cos(angle), y: y + distance * Math.sin(angle), radius };
    }
    placed.push(disc);
    discs[index] = disc;
  }
  return discs;
}
