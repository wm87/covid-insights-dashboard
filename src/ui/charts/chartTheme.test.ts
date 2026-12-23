import { describe, expect, it } from "vitest";
import { getDateAxisProps } from "./chartTheme";

const DAY_MS = 86_400_000;

function createPoints(from: string, days: number) {
  return Array.from({ length: days }, (_, day) => ({
    date: new Date(Date.parse(from) + day * DAY_MS).toISOString().slice(0, 10),
  }));
}

describe("getDateAxisProps", () => {
  it("labels month starts in long periods", () => {
    const axis = getDateAxisProps(createPoints("2021-12-15", 170));
    expect("ticks" in axis && axis.ticks.map(axis.tickFormatter)).toEqual([
      "Jan. 22",
      "Feb. 22",
      "März 22",
      "Apr. 22",
      "Mai 22",
      "Juni 22",
    ]);
  });

  it("labels days in short periods", () => {
    const axis = getDateAxisProps(createPoints("2021-12-30", 60));
    expect(axis).not.toHaveProperty("ticks");
    expect(axis.tickFormatter("2022-01-03")).toBe("3. Jan.");
  });

  it.each([1, 7, 31, 90, 92, 120, 200, 365, 1143])(
    "offers no label twice within %d days",
    (days) => {
      const points = createPoints("2020-01-22", days);
      const axis = getDateAxisProps(points);
      const candidates = "ticks" in axis ? axis.ticks : points.map(({ date }) => date);
      expect(new Set(candidates.map(axis.tickFormatter)).size).toBe(candidates.length);
    },
  );
});
