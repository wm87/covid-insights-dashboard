import type { Metric } from "./types";

interface MetricInfo {
  readonly label: string;
  /** A token from `tokens.css` with a light and a dark value. */
  readonly color: string;
  /** Daily counts swing with the weekday. Only for them does a 7-day average add information. */
  readonly isDaily: boolean;
  readonly caveat: string | null;
}

const RECOVERED_CAVEAT =
  "Genesene wurden nur bis zum 4. August 2021 erfasst, in den USA bis zum 13. Dezember 2020. Länder ohne Meldung fehlen in der Summe.";

export const METRIC_INFO: Record<Metric, MetricInfo> = {
  confirmed: {
    label: "Bestätigte Fälle",
    color: "var(--metric-confirmed)",
    isDaily: false,
    caveat: null,
  },
  newConfirmed: {
    label: "Neue Fälle pro Tag",
    color: "var(--metric-new-confirmed)",
    isDaily: true,
    caveat: "Nachträgliche Korrekturen der Länder können negative Tageswerte ergeben.",
  },
  deaths: { label: "Todesfälle", color: "var(--metric-deaths)", isDaily: false, caveat: null },
  recovered: {
    label: "Genesene",
    color: "var(--metric-recovered)",
    isDaily: false,
    caveat: RECOVERED_CAVEAT,
  },
  active: {
    label: "Aktive Fälle",
    color: "var(--metric-active)",
    isDaily: false,
    caveat: RECOVERED_CAVEAT,
  },
};
