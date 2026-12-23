import { formatCompact, formatMonth } from "../../lib/format";

const TICK = { fill: "var(--color-text-muted)", fontSize: 12 } as const;

export const CHART_MARGIN = { top: 8, right: 8, bottom: 0, left: 0 } as const;

export const GRID_PROPS = { stroke: "var(--color-border)", vertical: false } as const;

export const DATE_AXIS_PROPS = {
  axisLine: false,
  dataKey: "date",
  minTickGap: 48,
  tick: TICK,
  tickFormatter: (value: string) => formatMonth(value),
  tickLine: false,
} as const;

export const VALUE_AXIS_PROPS = {
  axisLine: false,
  tick: TICK,
  tickFormatter: (value: number) => formatCompact(value),
  tickLine: false,
  width: 68,
} as const;
