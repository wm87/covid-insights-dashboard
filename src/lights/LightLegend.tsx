import { formatNumber } from "../lib/format";

/** Says what a single light means. Weaker devices show fewer lights, so the number can differ. */
export function LightLegend({ unit }: { readonly unit: number }) {
  return (
    <p className="light-legend">
      <span>1 Licht:</span>
      <span>
        <span aria-hidden className="light-dot" />
        {formatNumber(unit)} Fälle
      </span>
      <span>
        <span aria-hidden className="light-dot light-dot-white" />
        weiß {formatNumber(unit)} Todesfälle
      </span>
    </p>
  );
}
