/**
 * A small archive with the peculiarities of the real one: provinces, quoted names, a country that
 * stopped reporting recoveries early, one that never did, one whose first case came after all
 * recovery reports had ended, and a correction on 2021-08-20.
 */
export const FIXTURE_FILES = ["confirmed", "deaths", "recovered"] as const;
type FixtureFile = (typeof FIXTURE_FILES)[number];

const DAY_MS = 86_400_000;
const FIRST_DAY = Date.UTC(2021, 6, 26);
const DAY_COUNT = 40;
/** 2021-08-04, the last day with any recoveries in the real archive. */
const LAST_RECOVERY_DAY = 9;
const CORRECTION_DAY = 25;

interface FixtureRow {
  readonly province: string;
  readonly country: string;
  readonly cases: number;
  readonly firstCaseDay: number;
  readonly lastRecoveryDay: number;
}

const row = (country: string, cases: number, options: Partial<FixtureRow> = {}): FixtureRow => ({
  province: "",
  country,
  cases,
  firstCaseDay: 0,
  lastRecoveryDay: LAST_RECOVERY_DAY,
  ...options,
});

const ROWS: readonly FixtureRow[] = [
  row("US", 1_000_000, { lastRecoveryDay: 2 }),
  row("India", 800_000),
  row("Brazil", 600_000),
  row("France", 300_000, { province: "Martinique" }),
  row("France", 100_000),
  row("Germany", 200_000),
  row("Sweden", 90_000, { lastRecoveryDay: -1 }),
  row("Korea, South", 50_000),
  row("Kosovo", 20_000),
  row("South Sudan", 10_000),
  row("Diamond Princess", 700),
  row("Tonga", 100, { firstCaseDay: 35, lastRecoveryDay: -1 }),
];

function toHeader(day: number): string {
  const date = new Date(FIRST_DAY + day * DAY_MS);
  return `${date.getUTCMonth() + 1}/${date.getUTCDate()}/${date.getUTCFullYear() % 100}`;
}

function getCount(
  file: FixtureFile,
  { cases, firstCaseDay, lastRecoveryDay }: FixtureRow,
  day: number,
): number {
  if (day < firstCaseDay) return 0;
  const correction = day >= CORRECTION_DAY ? cases / 50 : 0;
  const confirmed = cases + (cases / 100) * day - correction;
  if (file === "confirmed") return confirmed;
  if (file === "deaths") return Math.round(confirmed / 100);
  return day > lastRecoveryDay ? 0 : Math.round(confirmed / 2);
}

const quote = (cell: string) => (cell.includes(",") ? `"${cell}"` : cell);

export function createArchiveCsv(file: FixtureFile): string {
  const days = Array.from({ length: DAY_COUNT }, (_, day) => day);
  const header = ["Province/State", "Country/Region", "Lat", "Long", ...days.map(toHeader)];
  const body = ROWS.map((entry) => [
    quote(entry.province),
    quote(entry.country),
    "0.0",
    "0.0",
    ...days.map((day) => String(getCount(file, entry, day))),
  ]);
  return [header, ...body].map((cells) => cells.join(",")).join("\n");
}

export function findFixtureCsv(url: string): string | undefined {
  const file = FIXTURE_FILES.find((name) => url.endsWith(`_${name}_global.csv`));
  return file && createArchiveCsv(file);
}
