import { useEffect, useMemo, useState } from "react";
import {
  ComposableMap,
  Geography,
  Geographies,
  Graticule,
  Marker,
  Sphere,
} from "react-simple-maps";
import { geoCentroid } from "d3-geo";
import { feature } from "topojson-client";
import worldAtlas from "world-atlas/countries-110m.json";
import { Pause, Play } from "lucide-react";
import {
  canonicalCountryKey,
  getContinent,
  getContinentColor,
  getContinentLabel,
} from "../data/geography";
import type { CovidDataset, Metric } from "../types";

const worldGeography = feature(
  worldAtlas,
  worldAtlas.objects.countries,
);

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

const countryPalette = ["#eff1ff", "#c5ccfa", "#929fee", "#6676e7", "#394bbd"];
const heatPalette = ["#315cc4", "#26b4c6", "#7dd36d", "#f7e14a", "#eb6548"];

function formatDate(value: string): string {
  return dateFormat.format(new Date(`${value}T00:00:00Z`));
}

function formatCompact(value: number): string {
  return compactFormat.format(value);
}

function getColor(value: number, maximum: number, palette: string[]): string {
  const intensity =
    Math.log1p(Math.max(0, value)) / Math.log1p(Math.max(1, maximum));
  const index = Math.min(palette.length - 1, Math.round(intensity * (palette.length - 1)));
  return palette[index];
}

export default function SpreadMap({
  dataset,
  metric,
  fromDate,
  toDate,
  selectedCountry,
  onSelectCountry,
  metricLabel,
}: {
  dataset: CovidDataset;
  metric: Metric;
  fromDate: string;
  toDate: string;
  selectedCountry: string;
  onSelectCountry: (country: string) => void;
  metricLabel: string;
}) {
  const [mapMode, setMapMode] = useState<"choropleth" | "bubbles" | "heatmap">(
    "choropleth",
  );
  const [grouping, setGrouping] = useState<"country" | "continent">("country");
  const [isPlaying, setIsPlaying] = useState(false);
  const [chosenIndex, setChosenIndex] = useState<number | null>(null);
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);

  const startIndex = Math.max(0, dataset.dates.indexOf(fromDate));
  const endIndex = Math.max(startIndex, dataset.dates.indexOf(toDate));
  const mapIndex =
    chosenIndex === null || chosenIndex < startIndex || chosenIndex > endIndex
      ? endIndex
      : chosenIndex;
  const date = dataset.dates[mapIndex];

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => {
      setChosenIndex((current) => {
        const index = current === null ? endIndex : current;
        const next = index + 30;
        return next > endIndex ? startIndex : next;
      });
    }, 850);
    return () => window.clearInterval(timer);
  }, [isPlaying, startIndex, endIndex]);

  const dataByCountry = useMemo(
    () =>
      new Map(
        dataset.countries.map((country) => [
          canonicalCountryKey(country.country),
          country,
        ]),
      ),
    [dataset],
  );

  const mapCountries = useMemo(
    () =>
      worldGeography.features.map((geography) => {
        const name = String(geography.properties?.name ?? "");
        const series = dataByCountry.get(canonicalCountryKey(name));
        const continent = getContinent(series?.country ?? name);
        const value = series?.[metric][mapIndex] ?? 0;
        const coordinates: [number, number] = geoCentroid(geography);
        return {
          geography,
          name,
          series,
          continent,
          value,
          coordinates,
        };
      }),
    [dataByCountry, metric, mapIndex],
  );

  const maximum = Math.max(1, ...mapCountries.map((country) => country.value));
  const continentTotals = useMemo(() => {
    const totals = new Map<string, number>();
    mapCountries.forEach(({ continent, value }) => {
      totals.set(continent, (totals.get(continent) ?? 0) + value);
    });
    return [...totals.entries()].sort((left, right) => left[0].localeCompare(right[0]));
  }, [mapCountries]);

  function togglePlayback() {
    if (!isPlaying && mapIndex >= endIndex) setChosenIndex(startIndex);
    setIsPlaying((playing) => !playing);
  }

  return (
    <article className="panel spread-map-panel">
      <div className="panel-heading spread-map-heading">
        <div>
          <div className="section-kicker">GEOGRAFISCHE AUSBREITUNG</div>
          <h2>Weltkarte mit Zeitverlauf</h2>
          <p>Historische Meldungen nach Land oder Kontinent · Stand {formatDate(date)}</p>
        </div>
        <div className="map-view-controls" role="group" aria-label="Kartenebene">
          {([
            ["choropleth", "Länderkarte"],
            ["bubbles", "Punkte"],
            ["heatmap", "Heatmap"],
          ] as const).map(([mode, label]) => (
            <button
              aria-pressed={mapMode === mode}
              className={mapMode === mode ? "map-mode-active" : ""}
              key={mode}
              onClick={() => setMapMode(mode)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="map-toolbar">
        <div className="map-group-control" role="group" aria-label="Gruppierung">
          <span>ANZEIGE NACH</span>
          <button
            aria-pressed={grouping === "country"}
            className={grouping === "country" ? "map-group-active" : ""}
            onClick={() => setGrouping("country")}
            type="button"
          >
            Länder
          </button>
          <button
            aria-pressed={grouping === "continent"}
            className={grouping === "continent" ? "map-group-active" : ""}
            onClick={() => setGrouping("continent")}
            type="button"
          >
            Kontinente
          </button>
        </div>
        <div className="map-value-summary">
          <span className="map-value-dot" />
          <strong>{formatCompact(dataset.countries.reduce((sum, item) => sum + (item[metric][mapIndex] ?? 0), 0))}</strong>
          <span>{metricLabel} am {formatDate(date)}</span>
        </div>
      </div>

      <div className="world-map-wrap">
        <ComposableMap
          aria-label={`COVID-19-Ausbreitung weltweit am ${formatDate(date)}`}
          className="world-map"
          height={430}
          projection="geoNaturalEarth1"
          projectionConfig={{ scale: 155 }}
          role="img"
          width={960}
        >
          <Sphere fill="#f3f7fb" stroke="#dce5ef" strokeWidth={0.7} />
          <Graticule stroke="#dce5ef" strokeWidth={0.35} />
          <Geographies geography={worldGeography}>
            {({ geographies }) =>
              geographies.map((geography) => {
                const name = String(geography.properties?.name ?? "");
                const country = mapCountries.find((item) => item.name === name);
                const selected = country?.series?.country === selectedCountry;
                let fill = "#e8edf3";
                if (grouping === "continent") {
                  fill = getContinentColor(country?.continent ?? "Other");
                } else if (mapMode === "choropleth") {
                  fill = getColor(country?.value ?? 0, maximum, countryPalette);
                }

                return (
                  <Geography
                    aria-label={`${name}${country?.series ? `: ${numberFormat.format(country.value)}` : ""}`}
                    className="world-country"
                    fill={fill}
                    geography={geography}
                    key={geography.rsmKey}
                    onClick={() => country?.series && onSelectCountry(country.series.country)}
                    onMouseEnter={() =>
                      setHoveredCountry(
                        country?.series
                          ? `${country.series.country}: ${numberFormat.format(country.value)}`
                          : name,
                      )
                    }
                    onMouseLeave={() => setHoveredCountry(null)}
                    stroke={selected ? "#243b8f" : "#ffffff"}
                    strokeWidth={selected ? 1.15 : 0.55}
                    style={{ cursor: country?.series ? "pointer" : "default", outline: "none" }}
                  />
                );
              })
            }
          </Geographies>
          {mapMode !== "choropleth" &&
            mapCountries.map(({ name, series, value, coordinates }) => {
              if (!series || value <= 0) return null;
              const radius = 2.5 + Math.sqrt(value / maximum) * 13;
              const color =
                mapMode === "heatmap"
                  ? getColor(value, maximum, heatPalette)
                  : "#ffffff";

              return (
                <Marker coordinates={coordinates} key={name}>
                  <circle
                    aria-label={`${series.country}: ${numberFormat.format(value)}`}
                    className={mapMode === "heatmap" ? "map-heat-point" : "map-bubble"}
                    cx={0}
                    cy={0}
                    fill={color}
                    opacity={mapMode === "heatmap" ? 0.78 : 0.98}
                    onClick={() => onSelectCountry(series.country)}
                    r={radius}
                    stroke={mapMode === "heatmap" ? "#ffffff" : "#25324a"}
                    strokeWidth={mapMode === "heatmap" ? 0.35 : 1.25}
                    style={{ cursor: "pointer" }}
                  >
                    <title>{`${series.country} · ${numberFormat.format(value)}`}</title>
                  </circle>
                </Marker>
              );
            })}
        </ComposableMap>
      </div>

      <div className="map-hover-detail" aria-live="polite">
        {hoveredCountry ?? "Auf ein Land zeigen, um den Wert zu sehen"}
      </div>
      <div className="map-legend-row">
        {grouping === "continent" ? (
          <div className="continent-legend">
            {continentTotals.map(([continent]) => (
              <span key={continent}>
                <i style={{ backgroundColor: getContinentColor(continent) }} />
                {getContinentLabel(continent)}
              </span>
            ))}
          </div>
        ) : (
          <div className="map-scale-legend">
            <span>{mapMode === "heatmap" ? "Niedrig" : "Weniger Fälle"}</span>
            <i
              style={{
                backgroundImage: `linear-gradient(90deg, ${(mapMode === "heatmap" ? heatPalette : countryPalette).join(", ")})`,
              }}
            />
            <span>{mapMode === "heatmap" ? "Hoch" : "Mehr Fälle"}</span>
          </div>
        )}
        <span className="map-legend-caption">
          {mapMode === "choropleth" && grouping === "country"
            ? `Flächenfarbe zeigt ${metricLabel.toLocaleLowerCase("de")}`
            : mapMode === "choropleth"
              ? "Flächenfarbe zeigt Kontinentzugehörigkeit"
            : mapMode === "heatmap"
              ? "Unscharfe Punkte zeigen relative Meldungsdichte"
              : "Punktgröße entspricht dem relativen Fallwert"}
        </span>
      </div>

      <div className="map-timeline">
        <button
          aria-label={isPlaying ? "Animation pausieren" : "Animation abspielen"}
          className="map-play-button"
          onClick={togglePlayback}
          type="button"
        >
          {isPlaying ? <Pause size={15} /> : <Play size={15} />}
          {isPlaying ? "Pause" : "Monatsverlauf"}
        </button>
        <span>{formatDate(dataset.dates[startIndex])}</span>
        <input
          aria-label="Karten-Datum"
          max={endIndex}
          min={startIndex}
          onChange={(event) => {
            setIsPlaying(false);
            setChosenIndex(Number(event.target.value));
          }}
          type="range"
          value={mapIndex}
        />
        <span>{formatDate(dataset.dates[endIndex])}</span>
        <strong>{formatDate(date)}</strong>
      </div>
      <p className="map-source-note">
        Ländergrenzen: Natural Earth · Klicke ein Land oder einen Punkt an, um dessen Zeitreihe auszuwählen.
      </p>
    </article>
  );
}
