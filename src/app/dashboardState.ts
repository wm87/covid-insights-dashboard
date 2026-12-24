import { findCountryByCode } from "../domain/countries";
import { METRICS, type Metric } from "../domain/types";
import { LIGHT_FORMS, type LightForm } from "../lights/forms";

export const VIEWS = [
  "story",
  "lights",
  "overview",
  "trends",
  "heatmap",
  "map",
  "countries",
  "sources",
] as const;
export type View = (typeof VIEWS)[number];

export const GROUPINGS = ["country", "continent"] as const;
export type Grouping = (typeof GROUPINGS)[number];

/** One slot per series colour. An empty slot keeps the other countries' colours unchanged. */
export type ComparisonSlots = readonly (string | null)[];

export interface DashboardState {
  readonly view: View;
  readonly metric: Metric;
  /** ISO code of the selected country, `null` for the whole world. */
  readonly country: string | null;
  readonly from: string | null;
  readonly to: string | null;
  readonly comparison: ComparisonSlots;
  readonly grouping: Grouping;
  readonly showAverage: boolean;
  /** What the lights show. */
  readonly form: LightForm;
}

export const DEFAULT_STATE: DashboardState = {
  view: "story",
  metric: "confirmed",
  country: null,
  from: null,
  to: null,
  comparison: ["US", "IN", "BR", "DE", "FR"],
  grouping: "country",
  showAverage: true,
  form: "countries",
};

export const MAX_COMPARISON = 8;

function oneOf<Option extends string>(
  options: readonly Option[],
  value: string | null,
  fallback: Option,
): Option {
  return options.find((option) => option === value) ?? fallback;
}

function parseDate(value: string | null): string | null {
  if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return Number.isNaN(Date.parse(value)) ? null : value;
}

function parseCountry(value: string | null): string | null {
  return value !== null && findCountryByCode(value) ? value : null;
}

function parseComparison(value: string | null): ComparisonSlots {
  if (value === null) return DEFAULT_STATE.comparison;
  const slots = value.split(",").slice(0, MAX_COMPARISON).map(parseCountry);
  return slots.map((code, index) => (slots.indexOf(code) === index ? code : null));
}

/** Reads the state from a query string. Unknown or broken values fall back to the default. */
export function parseDashboardState(search: string): DashboardState {
  const params = new URLSearchParams(search);
  return {
    // Links with a selection but no view existed before the story and mean the overview.
    view: oneOf(VIEWS, params.get("view"), params.size === 0 ? "story" : "overview"),
    metric: oneOf(METRICS, params.get("metric"), DEFAULT_STATE.metric),
    country: parseCountry(params.get("country")),
    from: parseDate(params.get("from")),
    to: parseDate(params.get("to")),
    comparison: parseComparison(params.get("compare")),
    grouping: oneOf(GROUPINGS, params.get("group"), DEFAULT_STATE.grouping),
    showAverage: params.get("average") !== "off",
    form: oneOf(LIGHT_FORMS, params.get("form"), DEFAULT_STATE.form),
  };
}

/** Writes only what differs from the default, so that shared links stay short. */
export function serializeDashboardState(state: DashboardState): string {
  const comparison = state.comparison.map((code) => code ?? "").join(",");
  const entries: [string, string | null, string | null][] = [
    ["metric", state.metric, DEFAULT_STATE.metric],
    ["country", state.country, null],
    ["from", state.from, null],
    ["to", state.to, null],
    ["compare", comparison, DEFAULT_STATE.comparison.join(",")],
    ["group", state.grouping, DEFAULT_STATE.grouping],
    ["average", state.showAverage ? "on" : "off", "on"],
    ["form", state.form, DEFAULT_STATE.form],
  ];
  const params = new URLSearchParams();
  for (const [key, value, defaultValue] of entries) {
    if (value !== null && value !== defaultValue) params.set(key, value);
  }
  const isImplied = state.view === (params.size === 0 ? "story" : "overview");
  const query = new URLSearchParams([...(isImplied ? [] : [["view", state.view]]), ...params]);
  return query.size > 0 ? `?${query.toString()}` : "";
}

/** Adds a country in the first free slot or empties its slot. A full comparison stays as it is. */
export function toggleComparison(slots: ComparisonSlots, code: string): ComparisonSlots {
  if (slots.includes(code)) return slots.map((slot) => (slot === code ? null : slot));
  const free = slots.indexOf(null);
  if (free >= 0) return slots.with(free, code);
  return slots.length < MAX_COMPARISON ? [...slots, code] : slots;
}
