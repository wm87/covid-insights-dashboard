import { describe, expect, it } from "vitest";
import {
  getComparisonTrend,
  getCountryRanking,
  getTotalsAt,
  getTrend,
  toCsv,
} from "./analytics";
import type { CovidDataset } from "../types";

const dataset: CovidDataset = {
  dates: ["2020-01-01", "2020-01-02", "2020-01-03"],
  sourceUpdatedAt: "2020-01-03",
  countries: [
    {
      country: "Alpha",
      confirmed: [10, 20, 30],
      newConfirmed: [0, 10, 10],
      deaths: [1, 2, 3],
      recovered: [0, 2, 5],
      active: [9, 16, 22],
    },
    {
      country: "Beta, Republic",
      confirmed: [5, 10, 15],
      newConfirmed: [0, 5, 5],
      deaths: [0, 1, 1],
      recovered: [0, 1, 2],
      active: [5, 8, 12],
    },
  ],
};

describe("dashboard analytics", () => {
  it("aggregates global and country totals for the selected date", () => {
    expect(getTotalsAt(dataset, "2020-01-03")).toEqual({
      confirmed: 45,
      newConfirmed: 15,
      deaths: 4,
      recovered: 7,
      active: 34,
    });
    expect(getTotalsAt(dataset, "2020-01-02", "Alpha").confirmed).toBe(20);
  });

  it("calculates a trailing average without including future points", () => {
    expect(getTrend(dataset, "confirmed", "2020-01-01", "2020-01-03", "Alpha", 2)).toEqual([
      { date: "2020-01-01", value: 10, average: 10 },
      { date: "2020-01-02", value: 20, average: 15 },
      { date: "2020-01-03", value: 30, average: 25 },
    ]);
  });

  it("ranks countries by the selected metric and date", () => {
    expect(getCountryRanking(dataset.countries, "deaths", 2, 1)).toEqual([
      { country: "Alpha", value: 3 },
    ]);
  });

  it("builds independent country comparison series", () => {
    expect(
      getComparisonTrend(
        dataset,
        "confirmed",
        "2020-01-01",
        "2020-01-02",
        { groupBy: "country", countries: ["Alpha", "Beta, Republic"] },
      ),
    ).toEqual([
      { date: "2020-01-01", values: { Alpha: 10, "Beta, Republic": 5 } },
      { date: "2020-01-02", values: { Alpha: 20, "Beta, Republic": 10 } },
    ]);
  });

  it("aggregates comparison series by continent", () => {
    const geographicDataset: CovidDataset = {
      ...dataset,
      countries: [
        { ...dataset.countries[0], country: "US" },
        { ...dataset.countries[1], country: "France" },
        { ...dataset.countries[1], country: "MS Zaandam" },
      ],
    };

    expect(
      getComparisonTrend(
        geographicDataset,
        "confirmed",
        "2020-01-01",
        "2020-01-01",
        { groupBy: "continent" },
      )[0].values,
    ).toEqual({
      Europe: 5,
      "North America": 10,
      "Sonstige / offene See": 5,
    });
  });

  it("quotes CSV values containing commas and limits output to the date range", () => {
    const csv = toCsv(dataset, "2020-01-02", "2020-01-02", "Beta, Republic");
    expect(csv).toContain('"Beta, Republic"');
    expect(csv.split("\r\n")).toHaveLength(2);
    expect(() => toCsv(dataset, "2020-01-03", "2020-01-01")).toThrow(
      "Der gewählte Exportzeitraum ist ungültig.",
    );
  });
});
