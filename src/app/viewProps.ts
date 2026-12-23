import type { Country } from "../domain/countries";
import type { CovidDataset, DateRange } from "../domain/types";
import type { DashboardState } from "./dashboardState";
import type { UpdateDashboard } from "./useDashboardState";

/** What every view receives. The range is already fitted to the dataset. */
export interface ViewProps {
  readonly dataset: CovidDataset;
  readonly state: DashboardState;
  readonly range: DateRange;
  readonly country: Country | null;
  readonly update: UpdateDashboard;
}
