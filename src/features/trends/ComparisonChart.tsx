import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ComparisonPoint } from "../../domain/analytics";
import {
  CHART_MARGIN,
  getDateAxisProps,
  GRID_PROPS,
  VALUE_AXIS_PROPS,
} from "../../ui/charts/chartTheme";
import { ChartTooltip } from "../../ui/charts/ChartTooltip";
import type { ComparisonSeries } from "./comparisonSeries";

interface ComparisonChartProps {
  readonly points: readonly ComparisonPoint[];
  readonly series: readonly ComparisonSeries[];
}

export default function ComparisonChart({ points, series }: ComparisonChartProps) {
  const byDate = new Map(points.map((point) => [point.date, point]));

  return (
    <ResponsiveContainer height="100%" width="100%">
      <LineChart data={[...points]} margin={CHART_MARGIN}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis {...getDateAxisProps(points)} />
        <YAxis {...VALUE_AXIS_PROPS} />
        <Tooltip
          content={({ active, label: date }) => {
            const point = active ? byDate.get(String(date)) : undefined;
            if (!point) return null;
            const rows = series
              .map(({ key, label, color }) => ({
                key,
                label,
                color,
                value: point.values[key] ?? null,
              }))
              .sort((left, right) => (right.value ?? -Infinity) - (left.value ?? -Infinity));
            return <ChartTooltip date={point.date} rows={rows} />;
          }}
        />
        {series.map(({ key, label, color }) => (
          <Line
            activeDot={{ r: 4, strokeWidth: 0 }}
            dataKey={(point: ComparisonPoint) => point.values[key]}
            dot={false}
            isAnimationActive={false}
            key={key}
            name={label}
            stroke={color}
            strokeWidth={2}
            type="linear"
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
