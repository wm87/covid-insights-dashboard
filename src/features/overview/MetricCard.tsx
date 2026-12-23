import { ArrowDownRight, ArrowRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import type { Observation } from "../../domain/types";
import { formatCompact, formatDate, formatNumber } from "../../lib/format";

interface MetricCardProps {
  readonly title: string;
  readonly icon: LucideIcon;
  readonly color: string;
  readonly value: Observation;
  readonly previous: Observation;
  readonly lastReport: { readonly date: string; readonly value: number } | null;
}

function Change({ value, previous }: { readonly value: number; readonly previous: number }) {
  const change = value - previous;
  if (change === 0) {
    return (
      <>
        <ArrowRight aria-hidden size={14} /> unverändert zum Vortag
      </>
    );
  }
  const Icon = change > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <>
      <Icon aria-hidden size={14} />
      <strong>{formatNumber(Math.abs(change))}</strong>
      {change > 0 ? "mehr als am Vortag" : "weniger als am Vortag"}
    </>
  );
}

export function MetricCard({
  title,
  icon: Icon,
  color,
  value,
  previous,
  lastReport,
}: MetricCardProps) {
  return (
    <article className="panel metric-card">
      <h2>
        {title}
        <Icon aria-hidden color={color} size={20} />
      </h2>
      <p className="metric-value" title={formatNumber(value)}>
        {formatCompact(value)}
      </p>
      <p className="metric-note">
        {value !== null && previous !== null && <Change previous={previous} value={value} />}
        {value === null &&
          (lastReport
            ? `Zuletzt ${formatCompact(lastReport.value)} am ${formatDate(lastReport.date)}`
            : "Im Archiv nie gemeldet")}
      </p>
    </article>
  );
}
