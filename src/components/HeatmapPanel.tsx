import { useMemo, useState } from "react";
import { Grid3X3 } from "lucide-react";
import { getCountryRanking } from "../data/analytics";
import { HEATMAP_PALETTES } from "../data/geography";
import type { CovidDataset, Metric } from "../types";

const numberFormat = new Intl.NumberFormat("de-DE");
const monthFormat = new Intl.DateTimeFormat("de-DE", {
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});
const dateFormat = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatDate(value: string): string {
  return dateFormat.format(new Date(`${value}T00:00:00Z`));
}

export default function HeatmapPanel({
  dataset,
  metric,
  fromDate,
  toDate,
  onSelectCountry,
}: {
  dataset: CovidDataset;
  metric: Metric;
  fromDate: string;
  toDate: string;
  onSelectCountry: (country: string) => void;
}) {
  const [paletteName, setPaletteName] =
    useState<keyof typeof HEATMAP_PALETTES>("Viridis");
  const [logarithmic, setLogarithmic] = useState(true);
  const startIndex = Math.max(0, dataset.dates.indexOf(fromDate));
  const endIndex = Math.max(startIndex, dataset.dates.indexOf(toDate));

  const dateIndexes = useMemo(() => {
    const interval = 7;
    const indexes: number[] = [];
    for (let index = startIndex; index <= endIndex; index += interval) {
      indexes.push(index);
    }
    if (indexes.at(-1) !== endIndex) indexes.push(endIndex);
    return indexes;
  }, [startIndex, endIndex]);

  const countries = useMemo(
    () => getCountryRanking(dataset.countries, metric, endIndex, 20),
    [dataset, metric, endIndex],
  );
  const maximum = Math.max(
    1,
    ...countries.flatMap(({ country }) => {
      const series = dataset.countries.find((item) => item.country === country);
      return dateIndexes.map((index) => series?.[metric][index] ?? 0);
    }),
  );
  const palette = HEATMAP_PALETTES[paletteName];
  const maximumColorValue = logarithmic ? Math.log1p(maximum) : maximum;

  function getColor(value: number): string {
    const nonNegativeValue = Math.max(0, value);
    const normalized = logarithmic
      ? Math.log1p(nonNegativeValue) / maximumColorValue
      : nonNegativeValue / maximum;
    const colorIndex = Math.min(
      palette.length - 1,
      Math.round(normalized * (palette.length - 1)),
    );
    return palette[colorIndex];
  }

  return (
    <article className="panel heatmap-panel">
      <div className="panel-heading heatmap-heading">
        <div>
          <div className="section-kicker">ZEITRAUM × LÄNDER</div>
          <h2>Heatmap der Fälle nach Datum und Land</h2>
          <p>
            Wöchentliche Momentaufnahmen · Top 20 nach Gesamtwert
            {metric === "newConfirmed" ? " · tägliche Neu-Meldungen" : " · kumulierte Kennzahl"}
          </p>
        </div>
        <Grid3X3 className="heatmap-heading-icon" size={20} />
      </div>

      <div className="heatmap-controls">
        <label className="heatmap-select">
          <span>FARBSCHEMA</span>
          <select
            value={paletteName}
            onChange={(event) =>
              setPaletteName(event.target.value as keyof typeof HEATMAP_PALETTES)
            }
          >
            {Object.keys(HEATMAP_PALETTES).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label className="heatmap-log-control">
          <input
            type="checkbox"
            checked={logarithmic}
            onChange={(event) => setLogarithmic(event.target.checked)}
          />
          <span className="heatmap-checkmark" />
          <span>Logarithmische Skala</span>
        </label>
        <span className="heatmap-range">
          {formatDate(dataset.dates[startIndex])} — {formatDate(dataset.dates[endIndex])}
        </span>
      </div>

      <div className="heatmap-scroll" role="region" aria-label="COVID-19-Zeitreihen-Heatmap">
        <div
          className="heatmap-matrix"
          style={{
            gridTemplateColumns: `148px repeat(${dateIndexes.length}, 8px)`,
          }}
        >
          <div className="heatmap-corner">LAND / DATUM</div>
          {dateIndexes.map((index, column) => (
            <div className="heatmap-date" key={dataset.dates[index]} title={formatDate(dataset.dates[index])}>
              {column === 0 || column % Math.max(1, Math.round(dateIndexes.length / 9)) === 0
                ? monthFormat.format(new Date(`${dataset.dates[index]}T00:00:00Z`))
                : ""}
            </div>
          ))}
          {countries.map(({ country }) => {
            const series = dataset.countries.find((item) => item.country === country);
            return (
              <div className="heatmap-row-fragment" key={country}>
                <button
                  type="button"
                  className="heatmap-country"
                  onClick={() => onSelectCountry(country)}
                  title={`Zeitreihe für ${country} hervorheben`}
                >
                  {country}
                </button>
                {dateIndexes.map((index) => {
                  const value = series?.[metric][index] ?? 0;
                  return (
                    <span
                      aria-label={`${country}, ${formatDate(dataset.dates[index])}: ${numberFormat.format(value)}`}
                      className="heatmap-cell"
                      key={`${country}-${dataset.dates[index]}`}
                      role="img"
                      style={{ backgroundColor: getColor(value) }}
                      title={`${country} · ${formatDate(dataset.dates[index])}: ${numberFormat.format(value)}`}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      <div className="heatmap-footer">
        <span>Geringer Wert</span>
        <span className="heatmap-gradient" style={{ backgroundImage: `linear-gradient(90deg, ${palette.join(", ")})` }} />
        <span>Hoher Wert</span>
        <span className="heatmap-sample-note">Zellen zeigen Archivwerte am jeweiligen Stichtag</span>
      </div>
    </article>
  );
}
