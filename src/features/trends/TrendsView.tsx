import { lazy, Suspense, useMemo } from "react";
import type { ViewProps } from "../../app/viewProps";
import { getComparison, getMonthEnds } from "../../domain/analytics";
import { METRIC_INFO } from "../../domain/metrics";
import { formatRange } from "../../lib/format";
import { reloadIfOutdated } from "../../lib/reloadIfOutdated";
import { ChartLegend } from "../../ui/charts/ChartLegend";
import { DataTable } from "../../ui/charts/DataTable";
import { Checkbox } from "../../ui/Checkbox";
import { PanelHeader } from "../../ui/PanelHeader";
import { SegmentedControl } from "../../ui/SegmentedControl";
import { LoadingCard } from "../../ui/StatusCard";
import { getComparisonSeries } from "./comparisonSeries";
import { CountryPicker } from "./CountryPicker";

const ComparisonChart = lazy(reloadIfOutdated(() => import("./ComparisonChart")));

export function TrendsView({ dataset, state, range, update }: ViewProps) {
  const { metric, grouping, comparison } = state;
  const info = METRIC_INFO[metric];
  const showAverage = info.isDaily && state.showAverage;

  const series = useMemo(
    () => getComparisonSeries(dataset, { grouping, comparison }),
    [dataset, grouping, comparison],
  );
  const points = useMemo(
    () => getComparison(dataset, metric, range, series, showAverage),
    [dataset, metric, range, series, showAverage],
  );
  const monthEnds = getMonthEnds(dataset.dates, range).flatMap(
    (index) => points[index - range.fromIndex] ?? [],
  );
  const measure = showAverage ? `${info.label}, 7-Tage-Mittel` : info.label;

  return (
    <section className="panel">
      <PanelHeader
        description={`${measure} · ${formatRange(range)}`}
        title={grouping === "continent" ? "Kontinente im Vergleich" : "Länder im Vergleich"}
      >
        <SegmentedControl
          label="Zeitreihen gruppieren nach"
          onChange={(value) => {
            update({ grouping: value });
          }}
          options={[
            { value: "country", label: "Länder" },
            { value: "continent", label: "Kontinente" },
          ]}
          value={grouping}
        />
        {grouping === "country" && (
          <CountryPicker
            onChange={(slots) => {
              update({ comparison: slots });
            }}
            slots={comparison}
          />
        )}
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

      {series.length > 0 ? (
        <>
          <ChartLegend items={series} />
          <div className="chart chart-tall">
            <Suspense fallback={<LoadingCard label="Diagramm wird geladen" />}>
              <ComparisonChart points={points} series={series} />
            </Suspense>
          </div>
          {info.caveat !== null && <p className="caveat">{info.caveat}</p>}
          <DataTable
            caption={`${measure}, Werte zum Monatsende`}
            columns={series}
            rows={monthEnds}
          />
        </>
      ) : (
        <p className="empty">Wähle mindestens ein Land für den Vergleich aus.</p>
      )}
    </section>
  );
}
