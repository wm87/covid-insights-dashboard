import { Info, RefreshCw } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, type ComponentType } from "react";
import { resolveDateRange } from "../domain/analytics";
import { findCountryByCode } from "../domain/countries";
import { CountriesView } from "../features/countries/CountriesView";
import { OverviewView } from "../features/overview/OverviewView";
import { SourcesView } from "../features/sources/SourcesView";
import { TrendsView } from "../features/trends/TrendsView";
import { ErrorBoundary } from "../ui/ErrorBoundary";
import { ErrorCard, LoadingCard } from "../ui/StatusCard";
import type { View } from "./dashboardState";
import { FilterBar } from "./FilterBar";
import { getViewTitle } from "./navigation";
import { Sidebar } from "./Sidebar";
import { useArchive } from "./useArchive";
import { useDashboardState } from "./useDashboardState";
import type { ViewProps } from "./viewProps";

const VIEW_COMPONENTS: Record<View, ComponentType<ViewProps>> = {
  overview: OverviewView,
  trends: TrendsView,
  heatmap: lazy(() => import("../features/heatmap/HeatmapView")),
  map: lazy(() => import("../features/map/MapView")),
  countries: CountriesView,
  sources: SourcesView,
};

export function App() {
  const [state, update] = useDashboardState();
  const { dataset, error, isLoading, reload } = useArchive();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousView = useRef(state.view);
  const title = getViewTitle(state.view);

  const range = useMemo(
    () => (dataset ? resolveDateRange(dataset.dates, state.from, state.to) : null),
    [dataset, state.from, state.to],
  );
  const country = state.country === null ? null : (findCountryByCode(state.country) ?? null);
  const CurrentView = VIEW_COMPONENTS[state.view];

  useEffect(() => {
    document.title = `${title} · COVID Insights`;
    if (previousView.current === state.view) return;
    previousView.current = state.view;
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [state.view, title]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#content">
        Zum Inhalt springen
      </a>
      <Sidebar state={state} update={update} />

      <div className="page">
        <main>
          <header className="page-header">
            <h1 id="content" ref={headingRef} tabIndex={-1}>
              {title}
            </h1>
            <button
              // A disabled button would drop the keyboard focus as soon as somebody uses it.
              aria-disabled={isLoading}
              aria-label="Daten neu laden"
              className="icon-button"
              onClick={() => {
                if (!isLoading) reload();
              }}
              type="button"
            >
              <RefreshCw aria-hidden className={isLoading ? "spinning" : undefined} size={18} />
            </button>
          </header>

          <p className="notice">
            <Info aria-hidden size={18} />
            <span>
              <strong>Historische Daten, kein Live-Monitoring.</strong> Das Archiv der Johns Hopkins
              University endet am 9. März 2023.
            </span>
          </p>

          <FilterBar
            country={country}
            dataset={dataset}
            range={range}
            state={state}
            update={update}
          />

          {error !== null && (
            <ErrorCard
              actionLabel="Erneut versuchen"
              onAction={reload}
              title="Die Daten konnten nicht geladen werden"
            >
              {error}{" "}
              {dataset
                ? "Die zuletzt geladenen Werte bleiben sichtbar."
                : "Prüfe deine Internetverbindung und versuche es erneut."}
            </ErrorCard>
          )}
          {!dataset && isLoading && (
            <LoadingCard
              hint="Sie kommen direkt aus dem Archiv der Johns Hopkins University."
              label="Historische Daten werden geladen"
            />
          )}
          {dataset && range && (
            <ErrorBoundary
              fallback={
                <ErrorCard
                  actionLabel="Seite neu laden"
                  onAction={() => {
                    window.location.reload();
                  }}
                  title="Diese Ansicht konnte nicht angezeigt werden"
                >
                  Lade die Seite neu. Deine Filter bleiben dabei erhalten.
                </ErrorCard>
              }
              key={state.view}
            >
              <Suspense fallback={<LoadingCard label="Ansicht wird geladen" />}>
                <CurrentView
                  country={country}
                  dataset={dataset}
                  range={range}
                  state={state}
                  update={update}
                />
              </Suspense>
            </ErrorBoundary>
          )}
        </main>

        <footer className="page-footer">
          <span>
            Quelle:{" "}
            <a href="https://github.com/CSSEGISandData/COVID-19">
              Johns Hopkins CSSE COVID-19 Data Repository
            </a>
          </span>
          <span>Nicht für medizinische Entscheidungen geeignet</span>
        </footer>
      </div>
    </div>
  );
}
