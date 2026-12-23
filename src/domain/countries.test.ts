import { describe, expect, it } from "vitest";
import { feature } from "topojson-client";
import worldAtlas from "world-atlas/countries-110m.json";
import {
  COUNTRIES,
  findCountryByArchiveName,
  findCountryByCode,
  findCountryByMapId,
} from "./countries";

const mapFeatures = feature(worldAtlas, worldAtlas.objects.countries).features.map(
  ({ id, properties: { name } }) => ({ id: String(id ?? name), name }),
);

describe("country table", () => {
  it("has unique names, codes and map ids", () => {
    const isUnique = (values: unknown[]) => new Set(values).size === values.length;
    const mapIds = COUNTRIES.flatMap(({ mapId }) => mapId ?? []);
    expect(COUNTRIES).toHaveLength(201);
    expect(isUnique(COUNTRIES.map(({ archiveName }) => archiveName))).toBe(true);
    expect(isUnique(COUNTRIES.map(({ code }) => code))).toBe(true);
    expect(isUnique(COUNTRIES.map(({ label }) => label))).toBe(true);
    expect(isUnique(mapIds)).toBe(true);
  });

  it("only points to shapes that exist on the map", () => {
    const known = new Set(mapFeatures.map(({ id }) => id));
    expect(COUNTRIES.filter(({ mapId }) => mapId !== null && !known.has(mapId))).toEqual([]);
  });

  it("leaves exactly the shapes empty that the archive does not report", () => {
    const empty = mapFeatures.filter(({ id }) => !findCountryByMapId(id)).map(({ name }) => name);
    expect(empty.sort()).toEqual([
      "Falkland Is.",
      "Fr. S. Antarctic Lands",
      "Greenland",
      "N. Cyprus",
      "New Caledonia",
      "Puerto Rico",
      "Somaliland",
      "Turkmenistan",
      "W. Sahara",
    ]);
  });

  it("uses the residual group only for ships and sports events", () => {
    const others = COUNTRIES.filter(({ continent }) => continent === "Other");
    expect(others.map(({ archiveName }) => archiveName)).toEqual([
      "Diamond Princess",
      "MS Zaandam",
      "Summer Olympics 2020",
      "Winter Olympics 2022",
    ]);
  });

  it("matches the names that differ between archive, ISO and map", () => {
    expect(findCountryByArchiveName("Korea, South")?.code).toBe("KR");
    expect(findCountryByArchiveName("Taiwan*")).toMatchObject({ code: "TW", continent: "Asia" });
    expect(findCountryByCode("SS")).toMatchObject({ label: "Südsudan", mapId: "728" });
    expect(findCountryByMapId("Kosovo")).toMatchObject({ code: "XK", continent: "Europe" });
  });
});
