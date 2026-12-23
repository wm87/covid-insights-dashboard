import type { DashboardState } from "../../app/dashboardState";
import { groupByContinent, selectCountries, type ComparisonGroup } from "../../domain/analytics";
import { CONTINENT_LABELS, CONTINENTS, findCountryByCode } from "../../domain/countries";
import type { CovidDataset } from "../../domain/types";
import { SERIES_COLORS } from "../../lib/color";

export interface ComparisonSeries extends ComparisonGroup {
  readonly label: string;
  readonly color: string;
}

/** The colour belongs to the slot or continent. Removing one line never recolours another. */
export function getComparisonSeries(
  dataset: CovidDataset,
  { grouping, comparison }: Pick<DashboardState, "grouping" | "comparison">,
): ComparisonSeries[] {
  if (grouping === "continent") {
    const groups = new Map(
      groupByContinent(dataset, CONTINENTS).map((group) => [group.key, group]),
    );
    return CONTINENTS.flatMap((continent, index) => {
      const group = groups.get(continent);
      const color = SERIES_COLORS[index];
      return group && color ? [{ ...group, label: CONTINENT_LABELS[continent], color }] : [];
    });
  }
  return comparison.flatMap((code, slot) => {
    const country = code === null ? undefined : findCountryByCode(code);
    const color = SERIES_COLORS[slot];
    if (!country || !color) return [];
    const countries = selectCountries(dataset, country.archiveName);
    return [{ key: country.code, label: country.label, color, countries }];
  });
}
