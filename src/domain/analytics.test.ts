import { describe, expect, it } from "vitest";
import {
  getComparison,
  getLastReport,
  getMonthEnds,
  getTrend,
  getValueAt,
  groupByContinent,
  rankCountries,
  resolveDateRange,
  sumReported,
  trailingAverage,
} from "./analytics";
import { CONTINENTS } from "./countries";
import type { CountrySeries, CovidDataset, ObservationSeries } from "./types";

const dates = Array.from({ length: 10 }, (_, day) => `2020-01-${String(day + 25).padStart(2, "0")}`)
  .slice(0, 7)
  .concat("2020-02-01", "2020-02-02", "2020-02-03");

function country(archiveName: string, values: ObservationSeries): CountrySeries {
  return {
    archiveName,
    confirmed: values,
    newConfirmed: values,
    deaths: values,
    recovered: values,
    active: values,
  };
}

const dataset: CovidDataset = {
  dates,
  countries: [
    country("France", [0, 10, 20, 30, 40, 50, 60, 70, 80, 90]),
    country("US", [0, 1, 2, 3, 4, null, null, null, null, null]),
    country("MS Zaandam", [5, 5, 5, 5, 5, 5, 5, 5, 5, 5]),
  ],
};
const fullRange = resolveDateRange(dates, null, null);

describe("resolveDateRange", () => {
  it("covers the whole archive by default", () => {
    expect(fullRange).toEqual({ from: "2020-01-25", to: "2020-02-03", fromIndex: 0, toIndex: 9 });
  });

  it.each([
    ["dates before the archive", "2019-01-01", "2019-02-01", [0, 0]],
    ["dates after the archive", "2024-01-01", "2024-02-01", [9, 9]],
    ["a start after the end", "2020-02-02", "2020-01-27", [2, 2]],
    ["a valid period", "2020-01-27", "2020-02-01", [2, 7]],
  ])("handles %s", (_, from, to, [fromIndex, toIndex]) => {
    expect(resolveDateRange(dates, from, to)).toMatchObject({ fromIndex, toIndex });
  });
});

describe("sums and averages", () => {
  it("only calls a sum unknown when nobody reported", () => {
    expect(sumReported([null, 2, 3])).toBe(5);
    expect(sumReported([null, null])).toBeNull();
    expect(sumReported([])).toBeNull();
  });

  it("averages over reported days and never looks into the future", () => {
    expect(trailingAverage([10, 20, null, 40], 3)).toEqual([10, 15, null, 30]);
  });

  it("forgets days, reported or not, as soon as they leave the window", () => {
    const values = [90, null, 10, 20, 30, null, null, null, 50];
    expect(trailingAverage(values, 3)).toEqual([90, null, 50, 15, 20, null, null, null, 50]);
  });
});

describe("getValueAt", () => {
  it("distinguishes the world, one country and missing reports", () => {
    expect(getValueAt(dataset, "deaths", 9)).toBe(95);
    expect(getValueAt(dataset, "deaths", 9, "France")).toBe(90);
    expect(getValueAt(dataset, "deaths", 9, "US")).toBeNull();
    expect(getValueAt(dataset, "deaths", -1, "France")).toBeNull();
  });
});

describe("getLastReport", () => {
  it("finds the last report up to a day", () => {
    expect(getLastReport(dataset, "recovered", 9, "US")).toEqual({ date: "2020-01-29", value: 4 });
    expect(getLastReport(dataset, "recovered", 0, "US")).toBeNull();
  });
});

describe("getTrend", () => {
  it("includes the days before the period in the first averages", () => {
    const range = resolveDateRange(dates, "2020-02-01", null);
    const [first] = getTrend(dataset, "confirmed", range, "France");
    expect(first).toEqual({ date: "2020-02-01", value: 70, average: 40 });
  });

  it("returns one point per day", () => {
    expect(getTrend(dataset, "confirmed", fullRange)).toHaveLength(10);
  });

  it("adds up the world exactly as for a single day", () => {
    for (const metric of ["confirmed", "deaths", "recovered"] as const) {
      const values = getTrend(dataset, metric, fullRange).map(({ value }) => value);
      expect(values).toEqual(dates.map((_, index) => getValueAt(dataset, metric, index)));
    }
  });
});

describe("comparison", () => {
  it("groups countries by continent in a fixed order", () => {
    const groups = groupByContinent(dataset, CONTINENTS);
    expect(groups.map(({ key }) => key)).toEqual(["Europe", "North America", "Other"]);
  });

  it("returns raw or averaged values per group", () => {
    const groups = groupByContinent(dataset, ["Europe"]);
    const raw = getComparison(dataset, "confirmed", fullRange, groups, false);
    const averaged = getComparison(dataset, "confirmed", fullRange, groups, true);
    expect(raw.at(-1)).toEqual({ date: "2020-02-03", values: { Europe: 90 } });
    expect(averaged.at(-1)).toEqual({ date: "2020-02-03", values: { Europe: 60 } });
  });
});

describe("rankCountries", () => {
  it("leaves out countries without a report", () => {
    expect(rankCountries(dataset, "recovered", 9)).toEqual([
      { archiveName: "France", rank: 1, value: 90 },
      { archiveName: "MS Zaandam", rank: 2, value: 5 },
    ]);
  });
});

describe("getMonthEnds", () => {
  it("returns the last day of each month and the final day", () => {
    expect(getMonthEnds(dates, fullRange).map((index) => dates[index])).toEqual([
      "2020-01-31",
      "2020-02-03",
    ]);
  });
});
