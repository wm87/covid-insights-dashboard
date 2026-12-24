import { Info, RefreshCw } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, type ComponentType } from "react";
import { resolveDateRange } from "../domain/analytics";
import { findCountryByCode } from "../domain/countries";
import { CountriesView } from "../features/countries/CountriesView";
import { OverviewView } from "../features/overview/OverviewView";
import { SourcesView } from "../features/sources/SourcesView";
import { TrendsView } from "../features/trends/TrendsView";
import { reloadIfOutdated } from "../lib/reloadIfOutdated";
import { ErrorBoundary } from "../ui/ErrorBoundary";
import { SchemeToggle } from "../ui/SchemeToggle";
import { ErrorCard, LoadingCard } from "../ui/StatusCard";
import type { View } from "./dashboardState";
import { FilterBar } from "./FilterBar";
import { getViewTitle } from "./navigation";
import { Sidebar } from "./Sidebar";
import { useArchive } from "./useArchive";
import { useDashboardState } from "./useDashboardState";
import type { ViewProps } from "./viewProps";

/** These views fill the whole stage and bring their own controls. It is always night there. */
const STAGE_COMPONENTS = {
  story: lazy(reloadIfOutdated(() => import("../features/story/StoryView"))),
  lights: lazy(reloadIfOutdated(() => import("../features/lights/LightsView"))),
};
type StageView = keyof typeof STAGE_COMPONENTS;
const isStageView = (view: View): view is StageView => view in STAGE_COMPONENTS;

const VIEW_COMPONENTS: Record<Exclude<View, StageView>, ComponentType<ViewProps>> = {
  overview: OverviewView,
  trends: TrendsView,
  heatmap: lazy(reloadIfOutdated(() => import("../features/heatmap/HeatmapView"))),
  map: lazy(reloadIfOutdated(() => import("../features/map/MapView"))),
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

  useEffect(() => {
    document.title = `${title} · COVID Insights`;
    if (previousView.current === state.view) return;
    previousView.current = state.view;
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [state.view, title]);

  const heading = (
    <h1 id="content" ref={headingRef} tabIndex={-1}>
      {title}
    </h1>
  );
  const status = (
    <>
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
    </>
  );
  const crashNotice = (
    <ErrorCard
      actionLabel="Seite neu laden"
      onAction={() => {
        window.location.reload();
      }}
      title="Diese Ansicht konnte nicht angezeigt werden"
    >
      Lade die Seite neu. Deine Filter bleiben dabei erhalten.
    </ErrorCard>
  );

  const { view } = state;
  const StageComponent = isStageView(view) ? STAGE_COMPONENTS[view] : null;

  return (
    <div className="app-shell" data-stage={StageComponent !== null} data-view={view}>
      <a className="skip-link" href="#content">
        Zum Inhalt springen
      </a>
      <Sidebar state={state} update={update} />

      {StageComponent ? (
        <main className="stage">
          <ErrorBoundary fallback={crashNotice} key={view}>
            <Suspense fallback={<div className="story-header">{heading}</div>}>
              <StageComponent
                dataset={dataset}
                heading={heading}
                state={state}
                status={status}
                update={update}
              />
            </Suspense>
          </ErrorBoundary>
        </main>
      ) : (
        <div className="page">
          <main>
            <header className="page-header">
              {heading}
              <div className="page-actions">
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
                <SchemeToggle />
              </div>
            </header>

            <p className="notice">
              <Info aria-hidden size={18} />
              <span>
                <strong>Historische Daten, kein Live-Monitoring.</strong> Das Archiv der Johns
                Hopkins University endet am 9. März 2023.
              </span>
            </p>

            <FilterBar
              country={country}
              dataset={dataset}
              range={range}
              state={state}
              update={update}
            />

            {status}
            {dataset && range && !isStageView(view) && (
              <ErrorBoundary fallback={crashNotice} key={view}>
                <Suspense fallback={<LoadingCard label="Ansicht wird geladen" />}>
                  <DashboardView
                    country={country}
                    dataset={dataset}
                    range={range}
                    state={state}
                    update={update}
                    view={view}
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
      )}
    </div>
  );
}

function DashboardView({
  view,
  ...props
}: ViewProps & { readonly view: Exclude<View, StageView> }) {
  const CurrentView = VIEW_COMPONENTS[view];
  return <CurrentView {...props} />;
}
