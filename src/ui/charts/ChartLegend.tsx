interface LegendItem {
  readonly key: string;
  readonly label: string;
  readonly color: string;
  readonly isDashed?: boolean;
}

export function ChartLegend({ items }: { readonly items: readonly LegendItem[] }) {
  return (
    <ul className="chart-legend">
      {items.map(({ key, label, color, isDashed = false }) => (
        <li key={key}>
          <span className="line-swatch" data-dashed={isDashed} style={{ borderColor: color }} />
          {label}
        </li>
      ))}
    </ul>
  );
}
