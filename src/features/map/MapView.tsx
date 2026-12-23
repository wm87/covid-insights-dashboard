import { Pause, Play } from "lucide-react";
import { useMemo, useState } from "react";
import type { Grouping } from "../../app/dashboardState";
import type { ViewProps } from "../../app/viewProps";
import { getValueAt, groupByContinent, sumReported } from "../../domain/analytics";
import { CONTINENT_LABELS, CONTINENTS, type Continent, type Country } from "../../domain/countries";
import { METRIC_INFO } from "../../domain/metrics";
import { interpolateStops, scalePosition, SERIES_COLORS, type ColorStops } from "../../lib/color";
import { formatCompact, formatDate, formatNumber } from "../../lib/format";
import { PanelHeader } from "../../ui/PanelHeader";
import { ScaleLegend } from "../../ui/ScaleLegend";
import { SegmentedControl } from "../../ui/SegmentedControl";
import { COUNTRIES_NOT_ON_MAP } from "./mapShapes";
import { useMapTimeline } from "./useMapTimeline";
import { WorldMap, type MapLayer } from "./WorldMap";

const AREA_STOPS: ColorStops = ["#e8ebff", "#b9c2fa", "#8795f0", "#5667e8", "#2c3aa3"];
const HEAT_STOPS: ColorStops = ["#fde3cf", "#f9b384", "#f47230", "#c24d12", "#7a2c06"];
const BUBBLE_COLOR = "#27304a";

const LAYER_NOTES: Record<MapLayer, string> = {
  areas: "Je dunkler die Fläche, desto höher der Wert (logarithmische Skala).",
  bubbles: "Die Kreisfläche entspricht dem Wert.",
  heat: "Größe und Farbe der Punkte zeigen den Wert (Farbe logarithmisch).",
};

const CONTINENT_NOTE = "Die Flächenfarbe zeigt den Kontinent, die Summen stehen in der Legende.";

const continentColor = (continent: Continent) =>
  SERIES_COLORS[CONTINENTS.indexOf(continent)] ?? null;

export default function MapView({ dataset, state, range, update }: ViewProps) {
  const { metric } = state;
  const info = METRIC_INFO[metric];
  const [layer, setLayer] = useState<MapLayer>("areas");
  const [grouping, setGrouping] = useState<Grouping>("country");
  const timeline = useMapTimeline(range);
  const date = dataset.dates[timeline.index] ?? "";

  const series = useMemo(
    () => new Map(dataset.countries.map((entry) => [entry.archiveName, entry[metric]])),
    [dataset, metric],
  );
  const continents = useMemo(() => groupByContinent(dataset, CONTINENTS), [dataset]);

  const getValue = (country: Country) => series.get(country.archiveName)?.[timeline.index] ?? null;
  const maximum = dataset.countries.reduce(
    (highest, entry) => Math.max(highest, entry[metric][timeline.index] ?? 0),
    0,
  );
  const getAreaFill = (country: Country) => {
    if (grouping === "continent") return continentColor(country.continent);
    const value = getValue(country);
    return value === null || layer !== "areas"
      ? null
      : interpolateStops(AREA_STOPS, scalePosition(value, maximum, true));
  };
  const total = getValueAt(dataset, metric, timeline.index);
  const stops = layer === "heat" ? HEAT_STOPS : AREA_STOPS;

  return (
    <section className="panel">
      <PanelHeader
        description={`${info.label} am ${formatDate(date)}: ${formatNumber(total)}`}
        title="Weltkarte im Zeitverlauf"
      >
        <SegmentedControl
          label="Darstellung"
          onChange={setLayer}
          options={[
            { value: "areas", label: "Flächen" },
            { value: "bubbles", label: "Kreise" },
            { value: "heat", label: "Heatmap" },
          ]}
          value={layer}
        />
        <SegmentedControl
          label="Einfärben nach"
          onChange={setGrouping}
          options={[
            { value: "country", label: "Länder" },
            { value: "continent", label: "Kontinente" },
          ]}
          value={grouping}
        />
      </PanelHeader>

      <WorldMap
        description={`Weltkarte: ${info.label} am ${formatDate(date)}. Alle Werte stehen als Text in der Ansicht Länder.`}
        getFill={getAreaFill}
        getPointFill={(value) =>
          layer === "heat"
            ? interpolateStops(HEAT_STOPS, scalePosition(value, maximum, true))
            : BUBBLE_COLOR
        }
        getValue={getValue}
        layer={layer}
        maximum={maximum}
        onSelect={(code) => {
          update({ country: code });
        }}
        selectedCode={state.country}
      />

      <div className="map-timeline">
        <button className="button" onClick={timeline.togglePlayback} type="button">
          {timeline.isPlaying ? <Pause aria-hidden size={16} /> : <Play aria-hidden size={16} />}
          {timeline.isPlaying ? "Anhalten" : "Abspielen"}
        </button>
        <input
          aria-label="Datum auf der Karte"
          aria-valuetext={formatDate(date)}
          max={range.toIndex}
          min={range.fromIndex}
          onChange={({ target }) => {
            timeline.seek(target.valueAsNumber);
          }}
          type="range"
          value={timeline.index}
        />
        <output>{formatDate(date)}</output>
      </div>

      {grouping === "continent" ? (
        <ul className="continent-legend">
          {continents.map(({ key, countries }) => (
            <li key={key}>
              <span
                className="swatch"
                style={{ backgroundColor: continentColor(key as Continent) ?? undefined }}
              />
              {CONTINENT_LABELS[key as Continent]}
              <strong>
                {formatCompact(
                  sumReported(countries.map((entry) => entry[metric][timeline.index] ?? null)),
                )}
              </strong>
            </li>
          ))}
        </ul>
      ) : (
        layer !== "bubbles" && <ScaleLegend isLogarithmic maximum={maximum} stops={stops} />
      )}
      <p className="caveat">
        {grouping === "continent" && layer === "areas" ? CONTINENT_NOTE : LAYER_NOTES[layer]}{" "}
        {COUNTRIES_NOT_ON_MAP} kleine Länder sind auf dieser Karte nicht eingezeichnet, ihre Werte
        stehen in der Ansicht Länder. Grenzen: Natural Earth.
      </p>
      {info.caveat !== null && <p className="caveat">{info.caveat}</p>}
    </section>
  );
}
