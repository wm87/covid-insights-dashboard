import { describe, expect, it } from "vitest";
import { createArchiveCsv } from "../test/archiveFixture";
import { ArchiveError } from "./ArchiveError";
import {
  buildDataset,
  markUnreportedRecoveries,
  parseCumulativeCsv,
  parseDateHeader,
  toDailyChanges,
} from "./parseArchive";

const HEADER = "Province/State,Country/Region,Lat,Long,1/22/20,1/23/20";

describe("parseDateHeader", () => {
  it.each([
    ["2/29/20", "2020-02-29"],
    ["3/9/23", "2023-03-09"],
    ["3/9/2023", "2023-03-09"],
  ])("reads %s as %s", (header, expected) => {
    expect(parseDateHeader(header)).toBe(expected);
  });

  it.each(["2/30/20", "13/1/20", "1/1/203", "Lat", ""])("rejects %j", (header) => {
    expect(parseDateHeader(header)).toBeNull();
  });
});

describe("parseCumulativeCsv", () => {
  it("adds up the provinces of a country and keeps quoted names intact", () => {
    const table = parseCumulativeCsv(
      `${HEADER}\nHubei,China,0,0,1,4\nBeijing,China,0,0,2,3\n,"Korea, South",0,0,5,6`,
    );
    expect(table.dates).toEqual(["2020-01-22", "2020-01-23"]);
    expect(Object.fromEntries(table.byCountry)).toEqual({ China: [3, 7], "Korea, South": [5, 6] });
  });

  it("sorts the dates even if the columns are not", () => {
    const table = parseCumulativeCsv("Country/Region,1/23/20,1/22/20\nItaly,9,4");
    expect(table.dates).toEqual(["2020-01-22", "2020-01-23"]);
    expect(table.byCountry.get("Italy")).toEqual([4, 9]);
  });

  it.each([
    ["an empty file", ""],
    ["a header without rows", HEADER],
    ["an HTML error page", "<html>\n<body>Not found</body></html>"],
    ["a truncated row", `${HEADER}\n,Italy,0,0,1`],
    ["a row without a country", `${HEADER}\n,,0,0,1,2`],
    ["text instead of a number", `${HEADER}\n,Italy,0,0,1,abc`],
  ])("rejects %s instead of showing wrong numbers", (_, csv) => {
    expect(() => parseCumulativeCsv(csv)).toThrow(ArchiveError);
  });
});

describe("toDailyChanges", () => {
  it("keeps downward corrections and does not invent changes around gaps", () => {
    expect(toDailyChanges([0, 5, 4, null, 10])).toEqual([0, 5, -1, null, null]);
  });
});

describe("markUnreportedRecoveries", () => {
  it("treats zeros after the last report as missing", () => {
    expect(markUnreportedRecoveries([0, 3, 0, 0], [1, 5, 6, 7], 3)).toEqual([0, 3, null, null]);
  });

  it("treats a country that never reported as missing from its first case on", () => {
    expect(markUnreportedRecoveries([0, 0, 0], [0, 2, 3], 2)).toEqual([0, null, null]);
  });

  it("does not take the zero of a country without cases for a report after the end", () => {
    expect(markUnreportedRecoveries([0, 0, 0], [0, 0, 0], 1)).toEqual([0, 0, null]);
  });
});

describe("buildDataset", () => {
  const dataset = buildDataset({
    confirmed: parseCumulativeCsv(createArchiveCsv("confirmed")),
    deaths: parseCumulativeCsv(createArchiveCsv("deaths")),
    recovered: parseCumulativeCsv(createArchiveCsv("recovered")),
  });
  const germany = dataset.countries.find(({ archiveName }) => archiveName === "Germany");
  const sweden = dataset.countries.find(({ archiveName }) => archiveName === "Sweden");

  it("derives active cases only while recoveries are reported", () => {
    expect(germany?.active[0]).toBe(200_000 - 2_000 - 100_000);
    expect(germany?.active.at(-1)).toBeNull();
    expect(germany?.recovered.at(-1)).toBeNull();
    expect(sweden?.active.every((value) => value === null)).toBe(true);
  });

  it("marks dates that are missing in one file as unreported", () => {
    const { countries } = buildDataset({
      confirmed: parseCumulativeCsv("Country/Region,1/22/20,1/23/20\nItaly,3,9"),
      deaths: parseCumulativeCsv("Country/Region,1/22/20\nItaly,1"),
      recovered: parseCumulativeCsv("Country/Region,1/22/20,1/23/20\nSpain,1,1"),
    });
    expect(countries).toHaveLength(1);
    expect(countries[0]).toMatchObject({ deaths: [1, null], recovered: [null, null] });
  });
});
