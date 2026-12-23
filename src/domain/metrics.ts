import type { Metric } from "./types";

interface MetricInfo {
  readonly label: string;
  /** At least 3:1 contrast against white, as WCAG 1.4.11 asks for graphics. */
  readonly color: string;
  /** Daily counts swing with the weekday. Only for them does a 7-day average add information. */
  readonly isDaily: boolean;
  readonly caveat: string | null;
}

const RECOVERED_CAVEAT =
  "Genesene wurden nur bis zum 4. August 2021 erfasst, in den USA bis zum 13. Dezember 2020. Länder ohne Meldung fehlen in der Summe.";

export const METRIC_INFO: Record<Metric, MetricInfo> = {
  confirmed: { label: "Bestätigte Fälle", color: "#5667e8", isDaily: false, caveat: null },
  newConfirmed: {
    label: "Neue Fälle pro Tag",
    color: "#257de0",
    isDaily: true,
    caveat: "Nachträgliche Korrekturen der Länder können negative Tageswerte ergeben.",
  },
  deaths: { label: "Todesfälle", color: "#d64557", isDaily: false, caveat: null },
  recovered: { label: "Genesene", color: "#0f8a6a", isDaily: false, caveat: RECOVERED_CAVEAT },
  active: { label: "Aktive Fälle", color: "#b26a00", isDaily: false, caveat: RECOVERED_CAVEAT },
};
