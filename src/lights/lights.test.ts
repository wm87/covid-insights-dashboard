import { beforeAll, describe, expect, it } from "vitest";
import { buildDataset, parseCumulativeCsv } from "../domain/parseArchive";
import type { CovidDataset } from "../domain/types";
import { createArchiveCsv } from "../test/archiveFixture";
import { packDiscs, projectToMap } from "./discs";
import { chooseWhiteLights, createLights, getThresholdDays, NEVER, type Lights } from "./lights";
import { createLandDots, findPlace, getCountryAt, pickPlace } from "./places";

const UNIT = 1000;
let dataset: CovidDataset;
let lights: Lights;

beforeAll(() => {
  dataset = buildDataset({
    confirmed: parseCumulativeCsv(createArchiveCsv("confirmed")),
    deaths: parseCumulativeCsv(createArchiveCsv("deaths")),
    recovered: parseCumulativeCsv(createArchiveCsv("recovered")),
  });
  lights = createLights(dataset, UNIT);
});

describe("thresholds", () => {
  it("name the day on which each full unit was reached", () => {
    expect([...getThresholdDays([0, 9, 10, 35, 41], 10)]).toEqual([2, 3, 3, 4]);
  });

  it("ignore what a later correction has taken back", () => {
    expect([...getThresholdDays([10, 50, 20, 30], 10)]).toEqual([0, 1, 1]);
  });
});

describe("white lights", () => {
  it("are as many as the deaths, and none turns white before it has appeared", () => {
    const appearances = Uint16Array.from({ length: 200 }, (_, index) => Math.floor(index / 4));
    const deathDays = Uint16Array.from([0, 0, 1, 7, 7, 7, 20, 49, 49]);
    const whiteDays = chooseWhiteLights(appearances, deathDays, () => 0.9);
    const chosen = [...whiteDays].flatMap((day, light) => (day === NEVER ? [] : [{ day, light }]));
    expect(chosen.map(({ day }) => day).sort((a, b) => a - b)).toEqual([...deathDays]);
    for (const { day, light } of chosen) expect(appearances[light]).toBeLessThanOrEqual(day);
  });
});

describe("lights", () => {
  it("add up to the cases of every country", () => {
    const expected = dataset.countries.reduce(
      (sum, { archiveName, confirmed }) =>
        sum + (findPlace(archiveName) ? Math.floor((confirmed.at(-1) ?? 0) / UNIT) : 0),
      0,
    );
    expect(lights.count).toBe(expected);
    expect(lights.countByDay.at(-1)).toBe(expected);
    expect(lights.countries.reduce((sum, { total }) => sum + total, 0)).toBe(expected);
  });

  it("are sorted by their day, so that only the existing ones are drawn", () => {
    let previous = 0;
    for (let light = 0; light < lights.count; light += 1) {
      const day = lights.moments[light * 4] ?? 0;
      expect(day).toBeGreaterThanOrEqual(previous);
      previous = day;
    }
    const middle = lights.countByDay[10] ?? 0;
    expect(lights.moments[(middle - 1) * 4]).toBeLessThanOrEqual(10);
    expect(lights.moments[middle * 4]).toBeGreaterThan(10);
  });

  it("lie in their own country", () => {
    let [inside, all] = [0, 0];
    for (let light = 0; light < lights.count; light += 1) {
      const entry = lights.countries[lights.moments[light * 4 + 2] ?? 0];
      if (entry?.country.code !== "BR") continue;
      const longitude = ((lights.places[light * 2] ?? 0) / 32_767) * 180;
      const latitude = ((lights.places[light * 2 + 1] ?? 0) / 32_767) * 90;
      all += 1;
      if (getCountryAt([longitude, latitude]) === "Brazil") inside += 1;
    }
    expect(all).toBeGreaterThan(700);
    // Cells of half a degree are coarse where two countries meet.
    expect(inside / all).toBeGreaterThan(0.95);
  });

  it("are the same on every visit", () => {
    expect(createLights(dataset, UNIT).places).toEqual(lights.places);
  });
});

describe("places", () => {
  it("know countries, the ocean and what is not on the map", () => {
    expect(getCountryAt([10, 51])).toBe("Germany");
    expect(getCountryAt([-100, 40])).toBe("US");
    expect(getCountryAt([-30, 30])).toBeNull();
    expect(findPlace("Singapore")).toBeDefined();
    expect(findPlace("Diamond Princess")).toBeUndefined();
  });

  it("spread evenly over a country", () => {
    const place = findPlace("Germany");
    if (!place) throw new Error("Germany has no place");
    const [west] = pickPlace(place, 0, 0.5);
    for (const [longitude, latitude] of [pickPlace(place, 0.2, 0.1), pickPlace(place, 0.9, 0.9)]) {
      expect(longitude).toBeGreaterThan(5);
      expect(longitude).toBeLessThan(16);
      expect(latitude).toBeGreaterThan(47);
      expect(latitude).toBeLessThan(56);
    }
    expect(west).toBeGreaterThan(5);
  });

  it("cover the continents with dots", () => {
    const dots = createLandDots();
    expect(dots.length).toBeGreaterThan(15_000);
    expect(dots.some(({ country }) => country === "Germany")).toBe(true);
  });
});

describe("discs", () => {
  it("have a surface in proportion to the value and never overlap", () => {
    const discs = packDiscs([
      { center: [10, 51], value: 400 },
      { center: [2, 47], value: 100 },
      { center: [12, 50], value: 100 },
      { center: [5, 52], value: 0 },
    ]);
    const [large, small, other, none] = discs;
    if (!large || !small || !other || !none) throw new Error("A disc is missing");
    expect(large.radius / small.radius).toBeCloseTo(2);
    expect([large.x, large.y]).toEqual([...projectToMap([10, 51])]);
    expect(Math.hypot(small.x - large.x, small.y - large.y)).toBeGreaterThan(
      small.radius + large.radius,
    );
    expect(Math.hypot(small.x - other.x, small.y - other.y)).toBeGreaterThan(
      small.radius + other.radius,
    );
    expect(none.radius).toBe(0);
  });
});
