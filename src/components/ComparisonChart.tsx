import {
  CartesianGrid,
  Line,
  LineChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ComparisonPoint } from "../data/analytics";

const colors = [
  "#5667e8",
  "#e86674",
  "#22a482",
  "#e6a544",
  "#8159c7",
  "#318bb9",
  "#d977a9",
  "#778496",
];
const compactFormat = new Intl.NumberFormat("de-DE", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const numberFormat = new Intl.NumberFormat("de-DE", {
  maximumFractionDigits: 0,
});
const dateFormat = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function getChartPoints(data: ComparisonPoint[]): ComparisonPoint[] {
  const step = Math.max(1, Math.ceil(data.length / 180));
  return data.filter(
    (_, index) =>
      index === 0 || index === data.length - 1 || index % step === 0,
  );
}

export default function ComparisonChart({
  data,
  series,
}: {
  data: ComparisonPoint[];
  series: string[];
}) {
  const chartData = getChartPoints(data).map((point) => ({
    date: point.date,
    ...point.values,
  }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={chartData} margin={{ top: 12, right: 12, left: 0, bottom: 4 }}>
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
          tickFormatter={(value: number) => compactFormat.format(value)}
          axisLine={false}
          tickLine={false}
          width={52}
          tick={{ fill: "#98a0b2", fontSize: 11 }}
        />
        <Tooltip
          labelFormatter={(label) =>
            dateFormat.format(new Date(`${String(label)}T00:00:00Z`))
          }
          formatter={(value, name) => [
            numberFormat.format(Number(value)),
            String(name),
          ]}
          contentStyle={{
            border: "1px solid #e9edf3",
            borderRadius: 8,
            boxShadow: "0 5px 18px #19223815",
            fontSize: 10,
          }}
        />
        <Legend
          align="right"
          iconType="circle"
          iconSize={7}
          wrapperStyle={{ fontSize: 9, paddingTop: 8 }}
        />
        {series.map((name, index) => (
          <Line
            activeDot={{ r: 3 }}
            isAnimationActive={false}
            dataKey={name}
            dot={false}
            key={name}
            name={name}
            stroke={colors[index % colors.length]}
            strokeWidth={2}
            type="monotone"
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
