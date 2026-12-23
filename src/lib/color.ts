export type ColorStops = readonly [string, string, ...string[]];

/**
 * Fixed order, checked for colour-blind safety between neighbours. Never cycle through it. The
 * tokens in `tokens.css` hold a light and a dark value for each.
 */
export const SERIES_COLORS = [
  "var(--series-1)",
  "var(--series-2)",
  "var(--series-3)",
  "var(--series-4)",
  "var(--series-5)",
  "var(--series-6)",
  "var(--series-7)",
  "var(--series-8)",
] as const;

function channels(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 0xff, value & 0xff];
}

/** Blends evenly spaced stops the way a CSS `linear-gradient` does, so legends match the marks. */
export function interpolateStops(stops: ColorStops, position: number): string {
  const scaled = Math.min(1, Math.max(0, position)) * (stops.length - 1);
  const lower = Math.min(stops.length - 2, Math.floor(scaled));
  const start = channels(stops[lower] ?? stops[0]);
  const end = channels(stops[lower + 1] ?? stops[1]);
  const mixed = start.map((channel, index) =>
    Math.round(channel + ((end[index] ?? channel) - channel) * (scaled - lower)),
  );
  return `rgb(${mixed.join(" ")})`;
}

/** The logarithmic scale spans this many powers of ten below the maximum. */
const LOG_DECADES = 4;

/** The value at the light end of the scale. Anything below looks the same. */
export function scaleMinimum(maximum: number, isLogarithmic: boolean): number {
  return isLogarithmic ? Math.floor(maximum / 10 ** LOG_DECADES) : 0;
}

/** Position of a value on the colour scale from 0 to 1. Negative corrections count as zero. */
export function scalePosition(value: number, maximum: number, isLogarithmic: boolean): number {
  if (maximum <= 0 || value <= 0) return 0;
  const share = value / maximum;
  return isLogarithmic ? Math.max(0, 1 + Math.log10(share) / LOG_DECADES) : share;
}

export function toGradient(stops: ColorStops): string {
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}
