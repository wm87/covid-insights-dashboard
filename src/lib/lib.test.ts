import { describe, expect, it } from "vitest";
import {
  interpolateStops,
  scaleMinimum,
  scalePosition,
  toGradient,
  type ColorStops,
} from "./color";
import { formatCompact, formatDate, formatMonth, formatNumber, matchesSearch } from "./format";

const stops: ColorStops = ["#000000", "#ffffff", "#ff0000"];

describe("colour scale", () => {
  it.each([
    [-1, "rgb(0 0 0)"],
    [0.25, "rgb(128 128 128)"],
    [0.5, "rgb(255 255 255)"],
    [1, "rgb(255 0 0)"],
    [2, "rgb(255 0 0)"],
  ])("maps position %d to %s", (position, expected) => {
    expect(interpolateStops(stops, position)).toBe(expected);
  });

  it("places values linearly or logarithmically", () => {
    expect(scalePosition(50, 100, false)).toBe(0.5);
    expect(scalePosition(1_000, 100_000, true)).toBeCloseTo(0.5);
    expect(scalePosition(1, 100_000, true)).toBe(0);
    expect(scalePosition(-5, 100, true)).toBe(0);
    expect(scalePosition(5, 0, true)).toBe(0);
  });

  it("names the value at its light end", () => {
    expect(scaleMinimum(1_000_000, true)).toBe(100);
    expect(scaleMinimum(1_000_000, false)).toBe(0);
  });

  it("describes the same stops as a gradient", () => {
    expect(toGradient(stops)).toBe("linear-gradient(90deg, #000000, #ffffff, #ff0000)");
  });
});

describe("German formats", () => {
  it("never shows a missing value as zero", () => {
    expect(formatNumber(null)).toBe("k. A.");
    expect(formatCompact(null)).toBe("k. A.");
    expect(formatNumber(0)).toBe("0");
    expect(formatNumber(1_234_567.8)).toBe("1.234.568");
  });

  it("shortens millions and groups smaller numbers", () => {
    expect(formatCompact(7829)).toBe("7.829");
    expect(formatCompact(676_570_149)).toMatch(/^676,6\sMio\.$/);
  });

  it("formats dates independently of the local time zone", () => {
    expect(formatDate("2023-03-09")).toBe("9. März 2023");
    expect(formatMonth("2023-03-01")).toBe("März 23");
  });

  it("ignores case and surrounding spaces when searching", () => {
    expect(matchesSearch("Österreich", " öster ")).toBe(true);
    expect(matchesSearch("Italien", "x")).toBe(false);
  });
});
