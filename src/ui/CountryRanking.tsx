import type { RankedCountry } from "../domain/analytics";
import { findCountryByArchiveName } from "../domain/countries";
import { formatCompact, formatNumber } from "../lib/format";

interface CountryRankingProps {
  readonly entries: readonly RankedCountry[];
  readonly maximum: number;
  readonly color: string;
  readonly selectedCode: string | null;
  readonly onSelect: (code: string | null) => void;
}

/** Selecting the active country again returns to the worldwide view. */
export function CountryRanking({
  entries,
  maximum,
  color,
  selectedCode,
  onSelect,
}: CountryRankingProps) {
  return (
    <ol className="country-ranking">
      {entries.map(({ archiveName, rank, value }) => {
        const country = findCountryByArchiveName(archiveName);
        if (!country) return null;
        const isSelected = country.code === selectedCode;
        const share = maximum > 0 ? Math.max(0, value / maximum) : 0;
        return (
          <li key={archiveName} value={rank}>
            <button
              aria-pressed={isSelected}
              onClick={() => {
                onSelect(isSelected ? null : country.code);
              }}
              type="button"
            >
              <span aria-hidden className="ranking-position">
                {rank}
              </span>
              <span className="ranking-name">{country.label}</span>
              <span className="ranking-value" title={formatNumber(value)}>
                {formatCompact(value)}
              </span>
              <span aria-hidden className="ranking-bar">
                <span style={{ inlineSize: `${share * 100}%`, backgroundColor: color }} />
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
