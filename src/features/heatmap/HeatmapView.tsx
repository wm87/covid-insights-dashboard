import { useMemo, useState, type CSSProperties, type PointerEvent } from "react";
import type { ViewProps } from "../../app/viewProps";
import { rankCountries } from "../../domain/analytics";
import { findCountryByArchiveName } from "../../domain/countries";
import { METRIC_INFO } from "../../domain/metrics";
import { interpolateStops, scalePosition } from "../../lib/color";
import { formatDate, formatMonth, formatNumber } from "../../lib/format";
import { Checkbox } from "../../ui/Checkbox";
import { PanelHeader } from "../../ui/PanelHeader";
import { getTooltipPosition } from "../../lib/tooltipPosition";
import { PointerTooltip, type PointerTooltipProps } from "../../ui/PointerTooltip";
import { ScaleLegend } from "../../ui/ScaleLegend";
import { HEATMAP_PALETTES, PALETTE_NAMES, type PaletteName } from "./palettes";

const COUNTRY_COUNT = 20;
const DAYS_PER_CELL = 7;
const LABELLED_MONTHS = 9;

export default function HeatmapView({ dataset, state, range, update }: ViewProps) {
  const { metric } = state;
  const [paletteName, setPaletteName] = useState<PaletteName>("Viridis");
  const [isLogarithmic, setIsLogarithmic] = useState(true);
  const [hovered, setHovered] = useState<PointerTooltipProps | null>(null);
  const palette = HEATMAP_PALETTES[paletteName];

  /** Weekly steps back from the last day, so that the newest column is always the chosen date. */
  const columns = useMemo(() => {
    const indexes: number[] = [];
    for (let index = range.toIndex; index >= range.fromIndex; index -= DAYS_PER_CELL) {
      indexes.unshift(index);
    }
    return indexes;
  }, [range]);

  const { rows, maximum } = useMemo(() => {
    const series = new Map(dataset.countries.map((entry) => [entry.archiveName, entry[metric]]));
    const topRows = rankCountries(dataset, metric, range.toIndex)
      .slice(0, COUNTRY_COUNT)
      .flatMap(({ archiveName }) => {
        const country = findCountryByArchiveName(archiveName);
        const values = columns.map((index) => series.get(archiveName)?.[index] ?? null);
        return country ? [{ country, values }] : [];
      });
    const highest = topRows.reduce(
      (current, { values }) =>
        values.reduce<number>((top, value) => Math.max(top, value ?? 0), current),
      0,
    );
    return { rows: topRows, maximum: highest };
  }, [dataset, metric, range.toIndex, columns]);

  const dateOf = (column: number) => dataset.dates[columns[column] ?? -1] ?? "";
  const labelEvery = Math.max(1, Math.round(columns.length / LABELLED_MONTHS));

  const showCell = (event: PointerEvent<HTMLElement>) => {
    const cell = (event.target as Element).closest("td");
    const row = rows[(cell?.closest("tr")?.rowIndex ?? 0) - 1];
    const container = event.currentTarget.parentElement;
    if (!cell || !row || !container) {
      setHovered(null);
      return;
    }
    const column = cell.cellIndex - 1;
    setHovered({
      title: `${row.country.label}, ${formatDate(dateOf(column))}`,
      detail: `${METRIC_INFO[metric].label}: ${formatNumber(row.values[column] ?? null)}`,
      position: getTooltipPosition(container, event),
    });
  };

  return (
    <section className="panel">
      <PanelHeader
        description={`${METRIC_INFO[metric].label} in Wochenschritten · 20 Länder mit den höchsten Werten am ${formatDate(range.to)}`}
        title="Zeitraum und Länder"
      >
        <label className="field">
          <span>Farbschema</span>
          <select
            onChange={({ target }) => {
              const name = PALETTE_NAMES.find((option) => option === target.value);
              if (name) setPaletteName(name);
            }}
            value={paletteName}
          >
            {PALETTE_NAMES.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <Checkbox isChecked={isLogarithmic} onChange={setIsLogarithmic}>
          Logarithmische Skala
        </Checkbox>
      </PanelHeader>

      {rows.length === 0 ? (
        <p className="empty">Für diesen Tag liegen keine Meldungen vor.</p>
      ) : (
        <div className="tooltip-anchor">
          <div
            aria-label="Heatmap, waagerecht scrollbar"
            className="table-scroll"
            onPointerLeave={() => {
              setHovered(null);
            }}
            onPointerMove={showCell}
            role="region"
            // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex -- keyboard scrolling
            tabIndex={0}
          >
            <table className="heatmap" style={{ "--columns": columns.length } as CSSProperties}>
              <caption className="visually-hidden">
                {METRIC_INFO[metric].label} je Land und Woche
              </caption>
              <thead>
                <tr>
                  <th scope="col">Land</th>
                  {columns.map((index, column) => (
                    <th key={index} scope="col">
                      <span className="visually-hidden">{formatDate(dateOf(column))}</span>
                      {column % labelEvery === 0 && column <= columns.length - labelEvery / 2 && (
                        <span aria-hidden className="heatmap-month">
                          {formatMonth(dateOf(column))}
                        </span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ country, values }) => {
                  const isSelected = country.code === state.country;
                  return (
                    <tr key={country.code}>
                      <th scope="row">
                        <button
                          aria-pressed={isSelected}
                          onClick={() => {
                            update({ country: isSelected ? null : country.code });
                          }}
                          type="button"
                        >
                          {country.label}
                        </button>
                      </th>
                      {values.map((value, column) => (
                        <td
                          data-missing={value === null ? "" : undefined}
                          key={columns[column]}
                          style={
                            value === null
                              ? undefined
                              : ({
                                  "--cell": interpolateStops(
                                    palette,
                                    scalePosition(value, maximum, isLogarithmic),
                                  ),
                                } as CSSProperties)
                          }
                        >
                          {formatNumber(value)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {hovered && <PointerTooltip {...hovered} />}
        </div>
      )}

      <ScaleLegend isLogarithmic={isLogarithmic} maximum={maximum} stops={palette} />
    </section>
  );
}
