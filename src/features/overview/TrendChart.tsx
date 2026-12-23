import { useId } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TrendPoint } from "../../domain/analytics";
import {
  CHART_MARGIN,
  getDateAxisProps,
  GRID_PROPS,
  VALUE_AXIS_PROPS,
} from "../../ui/charts/chartTheme";
import { ChartTooltip } from "../../ui/charts/ChartTooltip";
import { AVERAGE_COLOR } from "./trendColors";

interface TrendChartProps {
  readonly points: readonly TrendPoint[];
  readonly label: string;
  readonly color: string;
  readonly showAverage: boolean;
}

export default function TrendChart({ points, label, color, showAverage }: TrendChartProps) {
  const gradientId = useId();
  const byDate = new Map(points.map((point) => [point.date, point]));

  return (
    <ResponsiveContainer height="100%" width="100%">
      <ComposedChart data={[...points]} margin={CHART_MARGIN}>
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.18} />
            <stop offset="100%" stopColor={color} stopOpacity={0.01} />
          </linearGradient>
        </defs>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis {...getDateAxisProps(points)} />
        <YAxis {...VALUE_AXIS_PROPS} />
        <Tooltip
          content={({ active, label: date }) => {
            const point = active ? byDate.get(String(date)) : undefined;
            if (!point) return null;
            const rows = [{ key: "value", label, color, value: point.value }];
            if (showAverage) {
              const average = {
                label: "7-Tage-Mittel",
                color: AVERAGE_COLOR,
                value: point.average,
              };
              rows.push({ key: "average", ...average });
            }
            return <ChartTooltip date={point.date} rows={rows} />;
          }}
        />
        <Area
          activeDot={{ r: 4, strokeWidth: 0 }}
          dataKey="value"
          fill={`url(#${gradientId})`}
          isAnimationActive={false}
          stroke={color}
          strokeWidth={showAverage ? 1.25 : 2}
          type="linear"
        />
        {showAverage && (
          <Line
            dataKey="average"
            dot={false}
            isAnimationActive={false}
            stroke={AVERAGE_COLOR}
            strokeDasharray="6 4"
            strokeWidth={2}
            type="linear"
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
