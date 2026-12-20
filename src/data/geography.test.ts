import { describe, expect, it } from "vitest";
import { canonicalCountryKey, getContinent } from "./geography";

describe("country geography", () => {
  it("normalizes common Johns Hopkins country labels for map matching", () => {
    expect(canonicalCountryKey("US")).toBe(
      canonicalCountryKey("United States of America"),
    );
    expect(canonicalCountryKey("Congo (Kinshasa)")).toBe(
      canonicalCountryKey("Dem. Rep. Congo"),
    );
    expect(canonicalCountryKey("Korea, South")).toBe(
      canonicalCountryKey("South Korea"),
    );
  });

  it("groups country aliases into continents", () => {
    expect(getContinent("US")).toBe("North America");
    expect(getContinent("Congo (Kinshasa)")).toBe("Africa");
    expect(getContinent("Korea, South")).toBe("Asia");
    expect(getContinent("Antarctica")).toBe("Antarctica");
  });
});
