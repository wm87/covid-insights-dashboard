import { describe, expect, it } from "vitest";
import readme from "../../README.md?raw";
import {
  DEFAULT_STATE,
  parseDashboardState,
  serializeDashboardState,
  toggleComparison,
  type DashboardState,
} from "./dashboardState";

describe("dashboard state in the URL", () => {
  it("keeps the address clean for the default state", () => {
    expect(serializeDashboardState(DEFAULT_STATE)).toBe("");
    expect(parseDashboardState("")).toEqual(DEFAULT_STATE);
  });

  it("survives a round trip", () => {
    const state: DashboardState = {
      view: "trends",
      metric: "deaths",
      country: "DE",
      from: "2020-03-01",
      to: "2021-03-01",
      comparison: ["US", null, "olympics-2020"],
      grouping: "continent",
      showAverage: false,
      form: "wave",
    };
    expect(parseDashboardState(serializeDashboardState(state))).toEqual(state);
  });

  it("starts with the story, but opens the overview for a selection without a view", () => {
    expect(parseDashboardState("").view).toBe("story");
    expect(parseDashboardState("?country=DE").view).toBe("overview");
    expect(serializeDashboardState({ ...DEFAULT_STATE, view: "overview" })).toBe("?view=overview");
    const selection = { ...DEFAULT_STATE, country: "DE" };
    expect(serializeDashboardState({ ...selection, view: "overview" })).toBe("?country=DE");
    expect(serializeDashboardState(selection)).toBe("?view=story&country=DE");
  });

  it("falls back to defaults for unknown or broken values", () => {
    const search = "?view=admin&metric=x&country=ZZ&from=yesterday&to=2021-99-99&group=planet";
    expect(parseDashboardState(search)).toEqual({ ...DEFAULT_STATE, view: "overview" });
  });

  it("drops duplicates, unknown codes and more than eight comparison countries", () => {
    const { comparison } = parseDashboardState("?compare=DE,DE,ZZ,US,FR,IT,ES,PL,AT,CH");
    expect(comparison).toEqual(["DE", null, null, "US", "FR", "IT", "ES", "PL"]);
  });

  it("can represent an empty comparison", () => {
    const search = serializeDashboardState({ ...DEFAULT_STATE, comparison: [null, null] });
    expect(parseDashboardState(search).comparison.every((slot) => slot === null)).toBe(true);
  });
});

describe("demo links in the README", () => {
  const links = [...readme.matchAll(/covid-insights-dashboard\/(\?[^)\s"]+)/g)].map(
    ([, query = ""]) => query,
  );

  it("finds the links", () => {
    expect(links.length).toBeGreaterThanOrEqual(5);
  });

  it.each(links)("%s opens exactly the view it promises", (query) => {
    const understood = new URLSearchParams(serializeDashboardState(parseDashboardState(query)));
    expect(Object.fromEntries(understood)).toEqual(Object.fromEntries(new URLSearchParams(query)));
  });
});

describe("toggleComparison", () => {
  it("empties a slot without moving the other countries", () => {
    expect(toggleComparison(["US", "IN", "BR"], "IN")).toEqual(["US", null, "BR"]);
  });

  it("reuses a free slot before adding one", () => {
    expect(toggleComparison(["US", null, "BR"], "DE")).toEqual(["US", "DE", "BR"]);
    expect(toggleComparison(["US"], "DE")).toEqual(["US", "DE"]);
  });

  it("does not grow beyond eight countries", () => {
    const full = ["US", "IN", "BR", "DE", "FR", "IT", "ES", "PL"];
    expect(toggleComparison(full, "AT")).toBe(full);
  });
});
