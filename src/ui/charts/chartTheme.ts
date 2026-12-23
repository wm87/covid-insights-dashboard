import { formatCompact, formatDay, formatMonth } from "../../lib/format";

const TICK = { fill: "var(--color-text-muted)", fontSize: 12 } as const;

export const CHART_MARGIN = { top: 8, right: 8, bottom: 0, left: 0 } as const;

export const GRID_PROPS = {
  stroke: "var(--color-border)",
  vertical: false,
  // Even without vertical lines, Recharts would measure the label of every single day to place them.
  verticalCoordinatesGenerator: (): number[] => [],
} as const;

const DATE_AXIS_PROPS = {
  axisLine: false,
  dataKey: "date",
  minTickGap: 48,
  tick: TICK,
  tickLine: false,
} as const;

/** Shorter periods get days on the axis, because they hold too few months to label. */
const MIN_MONTHS_ON_AXIS = 4;

/**
 * Labels the first of each month, or days in short periods. Placing labels anywhere else would
 * repeat a month as soon as two of them fall into it.
 */
export function getDateAxisProps(points: readonly { readonly date: string }[]) {
  const monthStarts = points.map(({ date }) => date).filter((date) => date.endsWith("-01"));
  return monthStarts.length >= MIN_MONTHS_ON_AXIS
    ? {
        ...DATE_AXIS_PROPS,
        ticks: monthStarts,
        tickFormatter: (value: string) => formatMonth(value),
      }
    : { ...DATE_AXIS_PROPS, tickFormatter: (value: string) => formatDay(value) };
}

export const VALUE_AXIS_PROPS = {
  axisLine: false,
  tick: TICK,
  tickFormatter: (value: number) => formatCompact(value),
  tickLine: false,
  width: 68,
} as const;
