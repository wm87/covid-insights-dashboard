import type { TrendPoint } from "../../domain/analytics";

const WIDTH = 100;
const HEIGHT = 28;
const MAX_POINTS = 80;

interface SparklineProps {
  readonly points: readonly TrendPoint[];
  readonly color: string;
}

/** The course at a glance. The chart and table below carry the exact values. */
export function Sparkline({ points, color }: SparklineProps) {
  const step = Math.max(1, Math.floor(points.length / MAX_POINTS));
  const values = points.filter((_, index) => index % step === 0).map(({ average }) => average);
  const highest = values.reduce<number>((top, value) => Math.max(top, value ?? 0), 0);
  if (highest === 0 || values.length < 2) return null;

  const path = values
    .map((value, index) => {
      if (value === null) return "";
      const isStart = index === 0 || values[index - 1] === null;
      const x = (index / (values.length - 1)) * WIDTH;
      const y = HEIGHT - 1 - (Math.max(0, value) / highest) * (HEIGHT - 2);
      return `${isStart ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join("");

  return (
    <svg
      aria-hidden
      className="sparkline"
      preserveAspectRatio="none"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
    >
      <path d={path} style={{ stroke: color }} />
    </svg>
  );
}
