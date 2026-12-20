import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Metric, TrendPoint } from "../types";

const metricColors: Record<Metric, string> = {
  confirmed: "#5667e8",
  newConfirmed: "#388fc5",
  deaths: "#e86674",
  recovered: "#22a482",
  active: "#e6a544",
};

const numberFormat = new Intl.NumberFormat("de-DE");
const compactFormat = new Intl.NumberFormat("de-DE", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const dateFormat = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatNumber(value: number): string {
  return numberFormat.format(Math.round(value));
}

function formatCompact(value: number): string {
  return compactFormat.format(value);
}

function formatDate(value: string): string {
  return dateFormat.format(new Date(`${value}T00:00:00Z`));
}

function ChartTooltip({
  active,
  payload,
  label,
  metric,
}: {
  active?: boolean;
  payload?: Array<{ value: number; dataKey: string }>;
  label?: string;
  metric: Metric;
}) {
  if (!active || !payload?.length || !label) return null;

  return (
    <div className="chart-tooltip">
      <span className="tooltip-date">{formatDate(label)}</span>
      {payload.map((item) => (
        <div className="tooltip-row" key={item.dataKey}>
          <span
            className="tooltip-dot"
            style={{
              backgroundColor:
                item.dataKey === "value" ? metricColors[metric] : "#22a482",
            }}
          />
          <span>{item.dataKey === "value" ? "Tageswert" : "7-Tage-Mittel"}</span>
          <strong>{formatNumber(item.value)}</strong>
        </div>
      ))}
    </div>
  );
}

export default function TrendChart({
  data,
  metric,
  showAverage,
}: {
  data: TrendPoint[];
  metric: Metric;
  showAverage: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 4 }}>
        <defs>
          <linearGradient id="metricFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={metricColors[metric]} stopOpacity={0.17} />
            <stop offset="100%" stopColor={metricColors[metric]} stopOpacity={0.01} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#edf0f5" vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={(value: string) =>
            new Date(`${value}T00:00:00Z`).toLocaleDateString("de-DE", {
              month: "short",
              year: "2-digit",
              timeZone: "UTC",
            })
          }
          axisLine={false}
          tickLine={false}
          tick={{ fill: "#98a0b2", fontSize: 11 }}
          minTickGap={44}
        />
        <YAxis
          tickFormatter={formatCompact}
          axisLine={false}
          tickLine={false}
          width={52}
          tick={{ fill: "#98a0b2", fontSize: 11 }}
        />
        <Tooltip content={<ChartTooltip metric={metric} />} />
        <Area
          type="monotone"
          dataKey="value"
          stroke={metricColors[metric]}
          strokeWidth={2}
          fill="url(#metricFill)"
          activeDot={{ r: 4, strokeWidth: 0 }}
        />
        {showAverage && (
          <Line
            type="monotone"
            dataKey="average"
            stroke="#22a482"
            strokeWidth={1.8}
            dot={false}
            strokeDasharray="5 4"
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}
