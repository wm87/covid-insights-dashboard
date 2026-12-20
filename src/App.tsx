import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  Download,
  FileText,
  Globe2,
  Grid3X3,
  HeartPulse,
  LayoutDashboard,
  LoaderCircle,
  Map as MapIcon,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  ShieldCheck,
  Skull,
  TrendingUp,
} from "lucide-react";
import {
  getComparisonTrend,
  getCountryRanking,
  getTotalsAt,
  getTrend,
  toCsv,
} from "./data/analytics";
import { loadCovidDataset } from "./data/covid";
import type { CovidDataset, Metric, View } from "./types";

const TrendChart = lazy(() => import("./components/TrendChart"));
const ComparisonChart = lazy(() => import("./components/ComparisonChart"));
const HeatmapPanel = lazy(() => import("./components/HeatmapPanel"));
const SpreadMap = lazy(() => import("./components/SpreadMap"));

const metricLabels: Record<Metric, string> = {
  confirmed: "Bestätigte Fälle",
  newConfirmed: "Neue Fälle pro Tag",
  deaths: "Todesfälle",
  recovered: "Genesene",
  active: "Aktive Fälle",
};

const metricColors: Record<Metric, string> = {
  confirmed: "#5667e8",
  newConfirmed: "#388fc5",
  deaths: "#e86674",
  recovered: "#22a482",
  active: "#e6a544",
};

const navItems: Array<{
  id: View;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "Übersicht", mobileLabel: "Start", icon: LayoutDashboard },
  { id: "trends", label: "Zeitverlauf", mobileLabel: "Zeit", icon: TrendingUp },
  { id: "heatmap", label: "Heatmap", mobileLabel: "Heatmap", icon: Grid3X3 },
  { id: "map", label: "Ausbreitungskarte", mobileLabel: "Karte", icon: MapIcon },
  { id: "countries", label: "Ländervergleich", mobileLabel: "Länder", icon: BarChart3 },
  { id: "sources", label: "Daten & Quellen", mobileLabel: "Quellen", icon: FileText },
];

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

function formatNumber(value: number): string {
  return numberFormat.format(Math.round(value));
}

function formatCompact(value: number): string {
  return compactFormat.format(value);
}

function formatDate(value: string): string {
  return dateFormat.format(new Date(`${value}T00:00:00Z`));
}

function previousDate(dataset: CovidDataset, date: string): string | undefined {
  const index = dataset.dates.indexOf(date);
  return index > 0 ? dataset.dates[index - 1] : undefined;
}

function MetricCard({
  title,
  value,
  previous,
  icon: Icon,
  color,
  note,
}: {
  title: string;
  value: number;
  previous?: number;
  icon: typeof Activity;
  color: string;
  note: string;
}) {
  const delta = previous === undefined ? undefined : value - previous;
  const isPositive = (delta ?? 0) >= 0;

  return (
    <article className="metric-card">
      <div className="metric-card-top">
        <span className="metric-label">{title}</span>
        <span className="metric-icon" style={{ color, backgroundColor: `${color}14` }}>
          <Icon size={18} strokeWidth={2} />
        </span>
      </div>
      <div className="metric-value">{formatCompact(value)}</div>
      <div className="metric-footer">
        {delta !== undefined ? (
          <span className={`delta ${isPositive ? "delta-up" : "delta-down"}`}>
            {isPositive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {formatNumber(Math.abs(delta))}
          </span>
        ) : (
          <span className="delta-placeholder">—</span>
        )}
        <span className="metric-note">{note}</span>
      </div>
    </article>
  );
}

function App() {
  const [dataset, setDataset] = useState<CovidDataset | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [view, setView] = useState<View>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [metric, setMetric] = useState<Metric>("confirmed");
  const [selectedCountry, setSelectedCountry] = useState("Global");
  const [comparisonScope, setComparisonScope] = useState<"countries" | "continents">(
    "countries",
  );
  const [comparisonCountries, setComparisonCountries] = useState<string[]>([
    "US",
    "India",
    "Brazil",
    "Germany",
    "France",
  ]);
  const [comparisonSearch, setComparisonSearch] = useState("");
  const [search, setSearch] = useState("");
  const [showAverage, setShowAverage] = useState(true);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    loadCovidDataset(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setDataset(result);
        setFromDate(result.dates[0]);
        setToDate(result.dates.at(-1) ?? result.dates[0]);
        const defaults = ["US", "India", "Brazil", "Germany", "France"];
        setComparisonCountries(
          result.countries
            .filter((country) => defaults.includes(country.country))
            .map((country) => country.country),
        );
        setIsLoading(false);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(
          error instanceof Error ? error.message : "Die Daten konnten nicht geladen werden.",
        );
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  const latestDate = dataset?.dates.at(-1) ?? "";
  const activeDate = toDate || latestDate;
  const dateRange = useMemo(() => {
    if (!dataset || !fromDate || !activeDate) return { from: "", to: "" };
    const start = dataset.dates.indexOf(fromDate);
    const end = dataset.dates.indexOf(activeDate);
    if (start < 0 || end < 0 || start > end) {
      return { from: dataset.dates[0], to: latestDate };
    }
    return { from: fromDate, to: activeDate };
  }, [dataset, fromDate, activeDate, latestDate]);

  const countrySeries = useMemo(
    () => dataset?.countries.find((country) => country.country === selectedCountry),
    [dataset, selectedCountry],
  );

  const totals = useMemo(
    () => (dataset && activeDate ? getTotalsAt(dataset, activeDate, countrySeries?.country) : null),
    [dataset, activeDate, countrySeries],
  );
  const previousTotals = useMemo(() => {
    if (!dataset || !activeDate) return null;
    const date = previousDate(dataset, activeDate);
    return date ? getTotalsAt(dataset, date, countrySeries?.country) : null;
  }, [dataset, activeDate, countrySeries]);

  const trend = useMemo(
    () =>
      dataset && dateRange.from && dateRange.to
        ? getTrend(
            dataset,
            metric,
            dateRange.from,
            dateRange.to,
            countrySeries?.country,
            showAverage ? 7 : 0,
          )
        : [],
    [dataset, metric, dateRange, countrySeries, showAverage],
  );

  const comparisonTrend = useMemo(() => {
    if (!dataset || !dateRange.from || !dateRange.to) return [];
    return getComparisonTrend(
      dataset,
      metric,
      dateRange.from,
      dateRange.to,
      comparisonScope === "continents"
        ? { groupBy: "continent" }
        : { groupBy: "country", countries: comparisonCountries },
      showAverage ? 7 : 0,
    );
  }, [
    dataset,
    metric,
    dateRange,
    comparisonScope,
    comparisonCountries,
    showAverage,
  ]);
  const comparisonSeries = Object.keys(comparisonTrend.at(-1)?.values ?? {});
  const matchingCountries = (dataset?.countries ?? []).filter((country) =>
    country.country.toLocaleLowerCase("de").includes(comparisonSearch.toLocaleLowerCase("de")),
  );

  const ranking = useMemo(() => {
    if (!dataset) return [];
    return getCountryRanking(
      dataset.countries,
      metric,
      Math.max(0, dataset.dates.indexOf(activeDate)),
      view === "countries" ? dataset.countries.length : 10,
    );
  }, [dataset, metric, activeDate, view]);

  const filteredRanking = useMemo(
    () =>
      ranking.filter((item) =>
        item.country.toLocaleLowerCase("de").includes(search.toLocaleLowerCase("de")),
      ),
    [ranking, search],
  );

  function downloadCsv() {
    if (!dataset || !dateRange.from || !dateRange.to) return;
    const file = new Blob(
      [`\uFEFF${toCsv(dataset, dateRange.from, dateRange.to, countrySeries?.country)}`],
      {
      type: "text/csv;charset=utf-8",
      },
    );
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `covid-insights-${dateRange.from}-${dateRange.to}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const isGlobal = selectedCountry === "Global";
  const shownCountryName = countrySeries?.country ?? "Global";
  const displayRanking = view === "countries" ? filteredRanking : ranking.slice(0, 5);

  function reloadDataset() {
    setIsLoading(true);
    setLoadError(null);
    setReloadKey((key) => key + 1);
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
        <div className="sidebar-header">
          <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setView("overview"); }}>
            <span className="brand-mark"><Activity size={20} strokeWidth={2.5} /></span>
            <span className="brand-copy">
              <strong>COVID<span>INSIGHTS</span></strong>
              <small>DATA INTELLIGENCE</small>
            </span>
          </a>
          <button
            aria-controls="primary-navigation"
            aria-expanded={!sidebarCollapsed}
            aria-label={sidebarCollapsed ? "Navigation ausklappen" : "Navigation einklappen"}
            className="sidebar-toggle"
            onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
            title={sidebarCollapsed ? "Navigation ausklappen" : "Navigation einklappen"}
            type="button"
          >
            {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="side-nav" id="primary-navigation" aria-label="Hauptnavigation">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              aria-label={label}
              className={`nav-item ${view === id ? "nav-item-active" : ""}`}
              key={id}
              onClick={() => setView(id)}
              title={label}
              type="button"
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
              {view === id && <span className="nav-active-mark" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-source-card">
          <span className="source-card-icon"><ShieldCheck size={18} /></span>
          <strong>Historisches Archiv</strong>
          <p>Diese Zeitreihen enden am 9. März 2023. Sie sind keine Echtzeitdaten.</p>
          <button type="button" onClick={() => setView("sources")}>Mehr erfahren <span>→</span></button>
        </div>
        <div className="sidebar-user">
          <span className="avatar">CI</span>
          <span><strong>Research workspace</strong><small>Öffentliche Daten</small></span>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{navItems.find((item) => item.id === view)?.label}</strong></div>
          <div className="topbar-actions">
            <span className="archive-pill"><span /> HISTORISCHES ARCHIV</span>
            <button className="icon-button" type="button" onClick={reloadDataset} disabled={isLoading} aria-label="Daten neu laden">
              <RefreshCw size={17} className={isLoading ? "spin" : ""} />
            </button>
            <button className="avatar avatar-small" type="button" aria-label="Workspace-Profil">CI</button>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> PUBLIC HEALTH DATA</div>
              <h1>{view === "overview" ? "Pandemic Intelligence" : navItems.find((item) => item.id === view)?.label}</h1>
              <p className="page-description">
                Transparente Einblicke in historische COVID-19-Zeitreihen.
                {dataset && <> Datenstand <strong>{formatDate(dataset.sourceUpdatedAt)}</strong></>}.
              </p>
            </div>
            <div className="heading-controls">
              <label className="select-control country-select">
                <Globe2 size={16} />
                <select
                  aria-label="Land auswählen"
                  value={selectedCountry}
                  onChange={(event) => setSelectedCountry(event.target.value)}
                  disabled={!dataset}
                >
                  <option value="Global">Weltweit · alle Länder</option>
                  {dataset?.countries.map((country) => (
                    <option key={country.country} value={country.country}>{country.country}</option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </label>
              <button className="button button-primary" type="button" onClick={downloadCsv} disabled={!dataset}>
                <Download size={16} /> Exportieren
              </button>
            </div>
          </section>

          <section className="filter-bar" aria-label="Dashboard-Filter">
            <div className="filter-label"><span className="filter-spark">⌁</span> ZEITRAUM</div>
            <label className="date-field">
              <span>VON</span>
              <input
                type="date"
                value={fromDate}
                min={dataset?.dates[0]}
                max={toDate || latestDate}
                onChange={(event) => setFromDate(event.target.value)}
                disabled={!dataset}
              />
            </label>
            <span className="date-separator">bis</span>
            <label className="date-field">
              <span>BIS</span>
              <input
                type="date"
                value={toDate}
                min={fromDate || dataset?.dates[0]}
                max={latestDate}
                onChange={(event) => setToDate(event.target.value)}
                disabled={!dataset}
              />
            </label>
            <div className="filter-divider" />
            <label className="metric-select">
              <span>KENNZAHL</span>
              <select value={metric} onChange={(event) => setMetric(event.target.value as Metric)}>
                {Object.entries(metricLabels).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
              <ChevronDown size={14} />
            </label>
            <div className="filter-spacer" />
            <span className="range-summary">{dateRange.from && dateRange.to ? `${formatDate(dateRange.from)} — ${formatDate(dateRange.to)}` : "Datenbereich"}</span>
          </section>

          {isLoading && !dataset ? (
            <section className="state-card loading-state" aria-live="polite">
              <LoaderCircle size={28} className="spin" />
              <strong>Historische Daten werden geladen</strong>
              <p>Die Zeitreihen werden direkt aus dem Johns-Hopkins-Archiv abgerufen.</p>
              <div className="loading-track"><span /></div>
            </section>
          ) : loadError && !dataset ? (
            <section className="state-card error-state" role="alert">
              <span className="state-icon"><AlertCircle size={24} /></span>
              <strong>Die Daten konnten nicht geladen werden</strong>
              <p>{loadError} Bitte prüfe deine Internetverbindung und versuche es erneut.</p>
              <button className="button button-primary" type="button" onClick={reloadDataset}><RefreshCw size={15} /> Erneut versuchen</button>
            </section>
          ) : dataset && totals ? (
            <>
              <div className="archive-notice">
                <span className="notice-icon"><AlertCircle size={16} /></span>
                <span><strong>Historische Daten, kein Live-Monitoring.</strong> Das CSSE-Archiv wurde am 9. März 2023 eingestellt. Aktuelle Fallzahlen sind hier nicht verfügbar.</span>
                <button type="button" onClick={() => setView("sources")} aria-label="Informationen zur Datenquelle"><ChevronDown size={16} /></button>
              </div>

              {loadError && (
                <div className="reload-warning" role="alert">
                  <AlertCircle size={16} />
                  <span>Daten konnten nicht aktualisiert werden: {loadError} Die zuletzt geladenen Werte bleiben sichtbar.</span>
                  <button className="text-button" type="button" onClick={reloadDataset}>Erneut versuchen</button>
                </div>
              )}

              {view === "sources" ? (
                <section className="sources-layout">
                  <article className="panel source-detail">
                    <div className="section-kicker">DATENHERKUNFT</div>
                    <h2>Offen dokumentiert. Klar eingeordnet.</h2>
                    <p>Dieses Dashboard visualisiert historische, globale COVID-19-Zeitreihen aus dem CSSE COVID-19 Data Repository der Johns Hopkins University. Die Quelldateien werden beim Laden direkt von GitHub abgerufen.</p>
                    <a className="source-link" href="https://github.com/CSSEGISandData/COVID-19" target="_blank" rel="noreferrer">CSSEGISandData / COVID-19 auf GitHub <span>↗</span></a>
                    <div className="source-metadata">
                      <div><span>LETZTER DATENSTAND</span><strong>{formatDate(dataset.sourceUpdatedAt)}</strong></div>
                      <div><span>ERSTER DATENPUNKT</span><strong>{formatDate(dataset.dates[0])}</strong></div>
                      <div><span>LÄNDER / REGIONEN</span><strong>{formatNumber(dataset.countries.length)}</strong></div>
                    </div>
                  </article>
                  <article className="panel methodology-panel">
                    <div className="section-kicker">METHODIK & GRENZEN</div>
                    <h3>Was du wissen solltest</h3>
                    <ul className="method-list">
                      <li><Check size={16} /><span>Provinzen und Bundesstaaten werden pro Land zusammengefasst.</span></li>
                      <li><Check size={16} /><span>Tägliche Neu-Meldungen sind die Differenz kumulierter Werte; nachträgliche Korrekturen können negative Tageswerte ergeben.</span></li>
                      <li><Check size={16} /><span>„Aktive Fälle“ sind rechnerisch aus bestätigten Fällen minus Todesfällen und Genesenen abgeleitet.</span></li>
                      <li><AlertCircle size={16} /><span>Die Genesenen-Zeitreihe ist in den späteren Archivjahren lückenhaft; daraus abgeleitete aktive Fälle sind entsprechend eingeschränkt.</span></li>
                      <li><AlertCircle size={16} /><span>Erfassungs- und Meldeverfahren unterscheiden sich nach Land und Zeitraum.</span></li>
                      <li><AlertCircle size={16} /><span>Die Angaben eignen sich nicht für medizinische Entscheidungen oder aktuelle Lageeinschätzungen.</span></li>
                    </ul>
                    <a className="license-link" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">Datenlizenz: CC BY 4.0 <span>↗</span></a>
                  </article>
                </section>
              ) : view === "heatmap" ? (
                <Suspense fallback={<div className="panel feature-loading">Heatmap wird vorbereitet …</div>}>
                  <HeatmapPanel
                    dataset={dataset}
                    metric={metric}
                    fromDate={dateRange.from}
                    toDate={dateRange.to}
                    onSelectCountry={setSelectedCountry}
                  />
                </Suspense>
              ) : view === "map" ? (
                <Suspense fallback={<div className="panel feature-loading">Weltkarte wird vorbereitet …</div>}>
                  <SpreadMap
                    dataset={dataset}
                    metric={metric}
                    metricLabel={metricLabels[metric]}
                    fromDate={dateRange.from}
                    toDate={dateRange.to}
                    selectedCountry={selectedCountry}
                    onSelectCountry={setSelectedCountry}
                  />
                </Suspense>
              ) : (
                <>
                  {view === "overview" && (
                    <section className="metrics-grid" aria-label="Kennzahlen">
                      <MetricCard title="Bestätigte Fälle" value={totals.confirmed} previous={previousTotals?.confirmed} icon={Activity} color="#5667e8" note="gegenüber dem Vortag" />
                      <MetricCard title="Neue Fälle" value={totals.newConfirmed} previous={previousTotals?.newConfirmed} icon={TrendingUp} color="#388fc5" note="Meldedifferenz zum Vortag" />
                      <MetricCard title="Todesfälle" value={totals.deaths} previous={previousTotals?.deaths} icon={Skull} color="#e86674" note="gegenüber dem Vortag" />
                      <MetricCard title="Genesene" value={totals.recovered} previous={previousTotals?.recovered} icon={HeartPulse} color="#22a482" note="gegenüber dem Vortag" />
                    </section>
                  )}

                  {(view === "overview" || view === "trends" || view === "countries") && (
                    <section className={`analysis-grid ${view !== "overview" ? "analysis-grid-wide" : ""}`}>
                    {(view === "overview" || view === "trends") && (
                      <article className="panel trend-panel">
                        <div className="panel-heading">
                          <div>
                            <div className="section-kicker">ZEITREIHENANALYSE</div>
                            <h2>
                              {metricLabels[metric]}
                              <span className="heading-muted">
                                · {view === "trends"
                                  ? comparisonScope === "continents"
                                    ? "Kontinentvergleich"
                                    : "Ländervergleich"
                                  : shownCountryName}
                              </span>
                            </h2>
                          </div>
                          <div className="trend-heading-controls">
                            {view === "trends" && (
                              <>
                                <div className="trend-scope-switch" role="group" aria-label="Zeitreihe gruppieren nach">
                                  <button
                                    aria-pressed={comparisonScope === "countries"}
                                    className={comparisonScope === "countries" ? "trend-scope-active" : ""}
                                    onClick={() => setComparisonScope("countries")}
                                    type="button"
                                  >
                                    Länder
                                  </button>
                                  <button
                                    aria-pressed={comparisonScope === "continents"}
                                    className={comparisonScope === "continents" ? "trend-scope-active" : ""}
                                    onClick={() => setComparisonScope("continents")}
                                    type="button"
                                  >
                                    Kontinente
                                  </button>
                                </div>
                                {comparisonScope === "countries" && (
                                  <details className="comparison-picker">
                                    <summary>{comparisonCountries.length} Länder</summary>
                                    <div className="comparison-menu">
                                      <label className="comparison-search">
                                        <Search size={14} />
                                        <input
                                          aria-label="Vergleichsland suchen"
                                          onChange={(event) => setComparisonSearch(event.target.value)}
                                          placeholder="Land suchen"
                                          value={comparisonSearch}
                                        />
                                      </label>
                                      <div className="comparison-country-list">
                                        {matchingCountries.map(({ country }) => (
                                          <label key={country}>
                                            <input
                                              checked={comparisonCountries.includes(country)}
                                              onChange={(event) =>
                                                setComparisonCountries((selected) =>
                                                  event.target.checked
                                                    ? [...selected, country]
                                                    : selected.filter((item) => item !== country),
                                                )
                                              }
                                              type="checkbox"
                                            />
                                            <span>{country}</span>
                                          </label>
                                        ))}
                                      </div>
                                    </div>
                                  </details>
                                )}
                              </>
                            )}
                            <label className="toggle-control">
                              <input type="checkbox" checked={showAverage} onChange={(event) => setShowAverage(event.target.checked)} />
                              <span className="toggle-track"><span /></span>
                              <span>7-Tage-Mittel</span>
                            </label>
                          </div>
                        </div>
                        <div className="chart-summary">
                          <strong>
                            {formatNumber(
                              view === "trends"
                                ? Object.values(comparisonTrend.at(-1)?.values ?? {}).reduce(
                                    (sum, value) => sum + value,
                                    0,
                                  )
                                : trend.at(-1)?.value ?? 0,
                            )}
                          </strong>
                          <span>
                            {view === "trends"
                              ? `${comparisonSeries.length} Vergleichsreihen am ${comparisonTrend.at(-1) ? formatDate(comparisonTrend.at(-1)!.date) : "—"}`
                              : `${metricLabels[metric].toLocaleLowerCase("de")} am ${trend.at(-1) ? formatDate(trend.at(-1)!.date) : "—"}`}
                          </span>
                        </div>
                        <div className="chart-wrap">
                          <Suspense fallback={<div className="chart-loading">Diagramm wird geladen …</div>}>
                            {view === "trends" ? (
                              comparisonSeries.length > 0 ? (
                                <ComparisonChart data={comparisonTrend} series={comparisonSeries} />
                              ) : (
                                <div className="chart-loading">Wähle mindestens ein Land für den Vergleich aus.</div>
                              )
                            ) : (
                              <TrendChart data={trend} metric={metric} showAverage={showAverage} />
                            )}
                          </Suspense>
                        </div>
                        <div className="chart-legend">
                          {view === "trends" ? (
                            <span>{comparisonScope === "continents" ? "Daten nach Kontinent aggregiert" : "Länder können über die Auswahl ergänzt werden"}</span>
                          ) : (
                            <>
                              <span><i style={{ backgroundColor: metricColors[metric] }} />Tageswert</span>
                              {showAverage && <span><i className="legend-dashed" />Gleitender 7-Tage-Durchschnitt</span>}
                            </>
                          )}
                          <span className="chart-range">{dateRange.from && dateRange.to ? `${formatDate(dateRange.from)} — ${formatDate(dateRange.to)}` : ""}</span>
                        </div>
                      </article>
                    )}

                    {(view === "overview" || view === "countries") && (
                      <article className="panel ranking-panel">
                        <div className="panel-heading ranking-heading">
                          <div>
                            <div className="section-kicker">{isGlobal ? "GLOBALE VERTEILUNG" : "LÄNDERVERGLEICH"}</div>
                            <h2>Nach Ländern</h2>
                          </div>
                          {view === "overview" ? (
                            <button className="text-button" type="button" onClick={() => setView("countries")}>Alle anzeigen <span>→</span></button>
                          ) : (
                            <label className="search-box">
                              <Search size={15} />
                              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Land suchen" aria-label="Land suchen" />
                            </label>
                          )}
                        </div>
                        <div className="ranking-subtitle">{metricLabels[metric]} <span>· {formatDate(activeDate)}</span></div>
                        <div className="country-list">
                          {displayRanking.map((item, index) => {
                            const share = ranking[0]?.value ? (item.value / ranking[0].value) * 100 : 0;
                            return (
                              <button className={`country-row ${selectedCountry === item.country ? "country-row-selected" : ""}`} type="button" key={item.country} onClick={() => setSelectedCountry(item.country)}>
                                <span className="country-rank">{String(index + 1).padStart(2, "0")}</span>
                                <span className="country-data">
                                  <span className="country-name">{item.country}</span>
                                  <span className="country-bar"><i style={{ width: `${Math.max(share, 3)}%`, backgroundColor: metricColors[metric] }} /></span>
                                </span>
                                <strong>{formatCompact(item.value)}</strong>
                              </button>
                            );
                          })}
                          {displayRanking.length === 0 && <p className="empty-search">Keine passenden Länder gefunden.</p>}
                        </div>
                        <div className="ranking-footer"><span><span className="live-dot" /> Archivwerte zum ausgewählten Stichtag</span>{view === "countries" && <span>{filteredRanking.length} Länder angezeigt</span>}</div>
                      </article>
                    )}
                    </section>
                  )}

                  {view === "overview" && (
                    <section className="bottom-grid">
                      <article className="panel insight-panel">
                        <span className="insight-icon"><Activity size={18} /></span>
                        <div><div className="section-kicker">KONTEXT</div><h3>Einordnung bleibt entscheidend</h3><p>Diese historischen Fallzahlen zeigen gemeldete Ereignisse und bilden die tatsächliche Ausbreitung nicht vollständig ab. Vergleiche zwischen Ländern sollten mit Vorsicht interpretiert werden.</p></div>
                        <button className="text-button" type="button" onClick={() => setView("sources")}>Methodik <span>→</span></button>
                      </article>
                      <article className="panel quick-stat">
                        <div className="section-kicker">AUSGEWÄHLTER BEREICH</div>
                        <div className="quick-stat-main"><Globe2 size={19} /><strong>{shownCountryName}</strong></div>
                        <span className="quick-stat-note">{isGlobal ? `${dataset.countries.length} erfasste Länder und Regionen` : "Einzellandansicht"} · Stand {formatDate(activeDate)}</span>
                      </article>
                    </section>
                  )}
                </>
              )}
              <footer className="page-footer">
                <span>Quelle: <a href="https://github.com/CSSEGISandData/COVID-19" target="_blank" rel="noreferrer">Johns Hopkins CSSE COVID-19 Data Repository</a></span>
                <span>Historisches Archiv · Nicht für klinische Entscheidungen geeignet</span>
              </footer>
            </>
          ) : null}
        </div>
      </main>
      <nav className="mobile-nav" aria-label="Mobile-Hauptnavigation">
        {navItems.map(({ id, label, mobileLabel, icon: Icon }) => (
          <button
            aria-current={view === id ? "page" : undefined}
            aria-label={label}
            key={id}
            onClick={() => setView(id)}
            type="button"
          >
            <Icon size={16} strokeWidth={1.9} />
            <span>{mobileLabel}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default App;
