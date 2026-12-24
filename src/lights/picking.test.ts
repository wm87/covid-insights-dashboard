import { describe, expect, it } from "vitest";
import { projectToMap } from "./discs";
import { getFormFrames, getStoryFrames, LIGHT_FORMS } from "./forms";
import type { LightCountry, Lights } from "./lights";
import { findPlaceOnGlobe, pick } from "./picking";

const stage = { width: 1200, height: 800 };
const frames = getFormFrames({ left: 20, top: 60, right: 1180, bottom: 640 }, stage);
const germany = {
  country: { archiveName: "Germany" },
  disc: { x: 0.5, y: 0.8, radius: 0.3 },
  total: 100,
} as LightCountry;
const lights = { countries: [germany], dayCount: 1000 } as unknown as Lights;
const focus = [10, 51 / 0.7] as const;

describe("finding what lies under the pointer", () => {
  it("looks through the middle of the globe to the place that faces the viewer", () => {
    const place = findPlaceOnGlobe({ x: 0, y: 0 }, focus);
    expect(place?.[0]).toBeCloseTo(10);
    expect(place?.[1]).toBeCloseTo(51);
    expect(findPlaceOnGlobe({ x: 1.2, y: 0 }, focus)).toBeNull();
  });

  it("knows the countries on globe, map and discs", () => {
    const { globe, map, countries } = frames;
    expect(pick("globe", globe, frames, focus, lights)).toEqual({ archiveName: "Germany" });
    const [x, y] = projectToMap([10, 51]);
    const onMap = { x: map.x + x * map.width, y: map.y - y * map.height };
    expect(pick("map", onMap, frames, focus, lights)).toEqual({ archiveName: "Germany" });
    const onDisc = {
      x: countries.x + 0.6 * countries.width,
      y: countries.y - 0.7 * countries.height,
    };
    expect(pick("countries", onDisc, frames, focus, lights)).toEqual({ archiveName: "Germany" });
    expect(pick("countries", { x: 0, y: 0 }, frames, focus, lights)).toBeNull();
    expect(pick("map", { x: 0, y: 0 }, frames, focus, lights)).toBeNull();
  });

  it("knows the days of the wave, and leaves the sea alone", () => {
    const { wave } = frames;
    const middle = { x: wave.x + wave.width / 2, y: wave.y - 10 };
    expect(pick("wave", middle, frames, focus, lights)).toEqual({ day: 500 });
    expect(pick("wave", { x: 0, y: 0 }, frames, focus, lights)).toBeNull();
    expect(pick("sea", middle, frames, focus, lights)).toBeNull();
  });
});

describe("the room for every form", () => {
  it.each([
    [390, 780],
    [700, 1000],
    [1200, 800],
    [2400, 1200],
  ])("stays on a stage of %i by %i", (width, height) => {
    const story = getStoryFrames(width, height);
    for (const form of LIGHT_FORMS) {
      expect(story[form].width).toBeGreaterThan(0);
      expect(story[form].height).toBeGreaterThan(0);
      expect(story[form].x).toBeLessThan(width);
      expect(story[form].y).toBeLessThan(height);
    }
  });
});
