import { describe, expect, it } from "vitest";
import { resolveDateRange } from "./analytics";
import { toCsv } from "./csv";
import type { CovidDataset } from "./types";

const dataset: CovidDataset = {
  dates: ["2021-08-04", "2021-08-05"],
  countries: [
    {
      archiveName: "Korea, South",
      confirmed: [10, 12],
      newConfirmed: [0, 2],
      deaths: [1, 1],
      recovered: [4, null],
      active: [5, null],
    },
    {
      archiveName: "Italy",
      confirmed: [7, 8],
      newConfirmed: [0, 1],
      deaths: [0, 0],
      recovered: [0, 0],
      active: [7, 8],
    },
  ],
};

describe("toCsv", () => {
  it("quotes names, leaves unreported values empty and keeps real zeros", () => {
    const range = resolveDateRange(dataset.dates, "2021-08-05", null);
    expect(toCsv(dataset, range).split("\r\n")).toEqual([
      "date,country,confirmed,new_confirmed,deaths,recovered,active",
      '2021-08-05,"Korea, South",12,2,1,,',
      "2021-08-05,Italy,8,1,0,0,8",
    ]);
  });

  it("exports a single country", () => {
    const range = resolveDateRange(dataset.dates, null, null);
    const rows = toCsv(dataset, range, "Italy").split("\r\n");
    expect(rows).toHaveLength(3);
    expect(rows.slice(1).every((row) => row.includes(",Italy,"))).toBe(true);
  });
});
