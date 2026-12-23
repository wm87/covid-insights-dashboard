import { describe, expect, it } from "vitest";
import { getTrend, resolveDateRange } from "../../domain/analytics";
import { buildDataset, parseCumulativeCsv } from "../../domain/parseArchive";
import { createArchiveCsv } from "../../test/archiveFixture";
import { createStoryData, interpolateDay } from "./storyData";

const dataset = buildDataset({
  confirmed: parseCumulativeCsv(createArchiveCsv("confirmed")),
  deaths: parseCumulativeCsv(createArchiveCsv("deaths")),
  recovered: parseCumulativeCsv(createArchiveCsv("recovered")),
});
const story = createStoryData(dataset);

describe("createStoryData", () => {
  it("agrees with the averages of the dashboard", () => {
    const range = resolveDateRange(dataset.dates, null, null);
    getTrend(dataset, "newConfirmed", range, "India").forEach(({ average }, day) => {
      expect(story.averages.get("India")?.[day]).toBeCloseTo(Math.max(0, average ?? 0));
    });
  });

  it("adds up the world and counts countries from their first case on", () => {
    const first = story.getFacts(0);
    const last = story.getFacts(story.dayCount - 1);
    expect(first.countries).toBe(10);
    expect(last.countries).toBe(11);
    expect(story.firstCases.get("Tonga")).toBe(35);
    expect(first.confirmed).toBe(3_170_700);
    expect(first.getConfirmed("Germany")).toBe(200_000);
    expect(last.getNewCases("Germany")).toBe(2_000);
    expect(last.getAverage("Nowhere")).toBe(0);
  });

  it("knows the highest average of a single country", () => {
    expect(story.highestAverage).toBeCloseTo(10_000);
  });
});

describe("interpolateDay", () => {
  it("fills the time between two days and stops at the end", () => {
    expect(interpolateDay([10, 20], 0.25)).toBe(12.5);
    expect(interpolateDay([10, 20], 1)).toBe(20);
    expect(interpolateDay([10, 20], 1.5)).toBe(20);
  });
});
