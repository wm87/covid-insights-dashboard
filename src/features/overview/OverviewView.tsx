import { Activity, HeartPulse, Ribbon, TrendingUp } from "lucide-react";
import { lazy, Suspense, useMemo } from "react";
import type { ViewProps } from "../../app/viewProps";
import { ViewLink } from "../../app/ViewLink";
import {
  getLastReport,
  getMonthEnds,
  getTrend,
  getValueAt,
  rankCountries,
} from "../../domain/analytics";
import { METRIC_INFO } from "../../domain/metrics";
import { formatDate, formatRange } from "../../lib/format";
import { reloadIfOutdated } from "../../lib/reloadIfOutdated";
import { ChartLegend } from "../../ui/charts/ChartLegend";
import { DataTable } from "../../ui/charts/DataTable";
import { Checkbox } from "../../ui/Checkbox";
import { CountryRanking } from "../../ui/CountryRanking";
import { PanelHeader } from "../../ui/PanelHeader";
import { LoadingCard } from "../../ui/StatusCard";
import { MetricCard } from "./MetricCard";
import { Sparkline } from "./Sparkline";
import { summarize } from "./summary";
import { AVERAGE_COLOR } from "./trendColors";

const TrendChart = lazy(reloadIfOutdated(() => import("./TrendChart")));

const CARDS = [
  { metric: "confirmed", title: "Bestätigte Fälle", icon: Activity },
  { metric: "newConfirmed", title: "Neue Fälle", icon: TrendingUp },
  { metric: "deaths", title: "Todesfälle", icon: Ribbon },
  { metric: "recovered", title: "Genesene", icon: HeartPulse },
] as const;

const TOP_COUNT = 6;

export function OverviewView({ dataset, state, range, country, update }: ViewProps) {
  const { metric } = state;
  const info = METRIC_INFO[metric];
  const showAverage = info.isDaily && state.showAverage;
  const archiveName = country?.archiveName ?? null;
  const place = country?.label ?? "weltweit";

  const trend = useMemo(
    () => getTrend(dataset, metric, range, archiveName),
    [dataset, metric, range, archiveName],
  );
  const summary = useMemo(
    () => summarize(dataset, range, archiveName),
    [dataset, range, archiveName],
  );
  const sparklines = useMemo(
    () =>
      new Map(
        CARDS.map((card) => [card.metric, getTrend(dataset, card.metric, range, archiveName)]),
      ),
    [dataset, range, archiveName],
  );
  const ranking = useMemo(
    () => rankCountries(dataset, metric, range.toIndex),
    [dataset, metric, range.toIndex],
  );
  const monthEnds = getMonthEnds(dataset.dates, range).flatMap((index) => {
    const point = trend[index - range.fromIndex];
    return point
      ? [{ date: point.date, values: { value: point.value, average: point.average } }]
      : [];
  });

  return (
    <>
      <section className="summary">
        <h2>{country ? country.label : "Die Welt"} auf einen Blick</h2>
        <p>{summary.join(" ")}</p>
        <div>
          <ViewLink className="text-link" state={state} update={update} view="lights">
            {country ? country.label : "Alle Fälle"} als Lichtermeer ansehen
          </ViewLink>
        </div>
      </section>

      <div className="metric-grid">
        {CARDS.map((card) => (
          <MetricCard
            color={METRIC_INFO[card.metric].color}
            icon={card.icon}
            key={card.metric}
            lastReport={getLastReport(dataset, card.metric, range.toIndex, archiveName)}
            previous={getValueAt(dataset, card.metric, range.toIndex - 1, archiveName)}
            title={card.title}
            value={getValueAt(dataset, card.metric, range.toIndex, archiveName)}
          >
            <Sparkline
              color={METRIC_INFO[card.metric].color}
              points={sparklines.get(card.metric) ?? []}
            />
          </MetricCard>
        ))}
      </div>

      <div className="overview-grid">
        <section className="panel">
          <PanelHeader description={formatRange(range)} title={`${info.label}: ${place}`}>
            {info.isDaily && (
              <Checkbox
                isChecked={showAverage}
                onChange={(isChecked) => {
                  update({ showAverage: isChecked });
                }}
              >
                7-Tage-Mittel
              </Checkbox>
            )}
          </PanelHeader>
          <div className="chart">
            <Suspense fallback={<LoadingCard label="Diagramm wird geladen" />}>
              <TrendChart
                color={info.color}
                label={info.label}
                points={trend}
                showAverage={showAverage}
              />
            </Suspense>
          </div>
          {showAverage && (
            <ChartLegend
              items={[
                { key: "value", label: info.label, color: info.color },
                { key: "average", label: "7-Tage-Mittel", color: AVERAGE_COLOR, isDashed: true },
              ]}
            />
          )}
          {info.caveat !== null && <p className="caveat">{info.caveat}</p>}
          <DataTable
            caption={`${info.label}, ${place}, Werte zum Monatsende`}
            columns={[
              { key: "value", label: info.label },
              ...(showAverage ? [{ key: "average", label: "7-Tage-Mittel" }] : []),
            ]}
            rows={monthEnds}
          />
        </section>

        <section className="panel">
          <PanelHeader
            description={`${info.label} am ${formatDate(range.to)}`}
            title="Höchste Werte nach Land"
          />
          {ranking.length > 0 ? (
            <CountryRanking
              color={info.color}
              entries={ranking.slice(0, TOP_COUNT)}
              maximum={ranking[0]?.value ?? 0}
              onSelect={(code) => {
                update({ country: code });
              }}
              selectedCode={state.country}
            />
          ) : (
            <p className="empty">Für diesen Tag liegen keine Meldungen vor.</p>
          )}
          <ViewLink className="text-link" state={state} update={update} view="countries">
            Alle Länder anzeigen
          </ViewLink>
        </section>
      </div>
    </>
  );
}
