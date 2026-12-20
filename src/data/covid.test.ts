import { describe, expect, it } from "vitest";
import { dailyChangesFromCumulative, parseDateHeader } from "./covid";

describe("COVID archive daily case counts", () => {
  it("derives daily changes while preserving downward data revisions", () => {
    expect(dailyChangesFromCumulative([0, 5, 4, 10])).toEqual([0, 5, -1, 6]);
  });
});

describe("COVID archive date headers", () => {
  it("normalizes valid short-year date headers to UTC ISO dates", () => {
    expect(parseDateHeader("2/29/20")).toBe("2020-02-29");
    expect(parseDateHeader("3/9/23")).toBe("2023-03-09");
  });

  it("rejects malformed or impossible date headers", () => {
    expect(parseDateHeader("2/30/20")).toBeNull();
    expect(parseDateHeader("Updated")).toBeNull();
  });
});
