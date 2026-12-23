/** The final commit of the discontinued archive. Pinning it keeps every load reproducible. */
const ARCHIVE_COMMIT = "4360e50239b4eb6b22f3a1759323748f36752177";

const toUrl = (name: string) =>
  `https://raw.githubusercontent.com/CSSEGISandData/COVID-19/${ARCHIVE_COMMIT}/csse_covid_19_data/csse_covid_19_time_series/time_series_covid19_${name}_global.csv`;

/** Also read by the build, which lets the browser fetch them before the app has started. */
export const ARCHIVE_FILES = {
  confirmed: toUrl("confirmed"),
  deaths: toUrl("deaths"),
  recovered: toUrl("recovered"),
} as const;
