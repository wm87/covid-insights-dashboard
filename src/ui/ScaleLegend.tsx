import { scaleMinimum, toGradient, type ColorStops } from "../lib/color";
import { formatCompact } from "../lib/format";

interface ScaleLegendProps {
  readonly stops: ColorStops;
  readonly maximum: number;
  readonly isLogarithmic: boolean;
}

export function ScaleLegend({ stops, maximum, isLogarithmic }: ScaleLegendProps) {
  const minimum = scaleMinimum(maximum, isLogarithmic);
  return (
    <div className="scale-legend">
      <span>
        {minimum > 0 ? `bis ${formatCompact(minimum)}` : "0"}
        <span className="scale-gradient" style={{ backgroundImage: toGradient(stops) }} />
        {formatCompact(maximum)}
      </span>
      <span>
        <span className="missing-swatch" />
        keine Daten
      </span>
    </div>
  );
}
