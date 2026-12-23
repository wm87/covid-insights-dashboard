import type { Observation } from "../../domain/types";
import { formatDate, formatNumber } from "../../lib/format";

export interface TooltipRow {
  readonly key: string;
  readonly label: string;
  readonly color: string;
  readonly value: Observation;
}

export function ChartTooltip({
  date,
  rows,
}: {
  readonly date: string;
  readonly rows: readonly TooltipRow[];
}) {
  return (
    <div className="tooltip">
      <strong>{formatDate(date)}</strong>
      <dl>
        {rows.map(({ key, label, color, value }) => (
          <div key={key}>
            <dt>
              <span className="swatch" style={{ backgroundColor: color }} />
              {label}
            </dt>
            <dd>{formatNumber(value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
