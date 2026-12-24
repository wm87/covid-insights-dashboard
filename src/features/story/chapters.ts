import type { LonLat } from "../../domain/types";
import { formatCompact, formatNumber } from "../../lib/format";
import type { LightForm } from "../../lights/forms";
import type { StoryFacts } from "./storyData";

interface Source {
  readonly label: string;
  readonly url: string;
}

export interface Chapter {
  readonly date: string;
  readonly focus: LonLat;
  readonly travel: number;
  readonly hold: number;
  /** What the lights show during this chapter. */
  readonly form: LightForm;
  readonly title: string;
  /** All figures come from the archive. Only the events need a source. */
  readonly getText: (facts: StoryFacts) => string;
  readonly source?: Source;
  /** Explains a new form. Only shown where the lights can be seen. */
  readonly lightText?: string;
}

const WORLD_POPULATION = 8_000_000_000;

export const CHAPTERS: readonly [Chapter, ...(readonly Chapter[])] = [
  {
    date: "2020-01-22",
    focus: [108, 30],
    travel: 0,
    hold: 5,
    form: "globe",
    title: "Es beginnt leise",
    getText: ({ confirmed, countries, getConfirmed }) =>
      `Am ersten Tag der Aufzeichnung sind ${formatNumber(confirmed)} Fälle bekannt, ${formatNumber(getConfirmed("China"))} davon in China. Weltweit melden ${countries} Länder Infektionen.`,
  },
  {
    date: "2020-03-11",
    focus: [12, 44],
    travel: 6,
    hold: 4,
    form: "globe",
    title: "Eine Pandemie",
    getText: ({ confirmed, countries }) =>
      `Sieben Wochen später stuft die Weltgesundheitsorganisation den Ausbruch als Pandemie ein. Jetzt sind ${countries} Länder betroffen und ${formatNumber(confirmed)} Fälle bestätigt.`,
    source: {
      label: "Weltgesundheitsorganisation",
      url: "https://www.who.int/europe/emergencies/situations/covid-19",
    },
  },
  {
    date: "2020-04-02",
    focus: [-92, 38],
    travel: 5,
    hold: 4,
    form: "globe",
    title: "Die erste Million",
    getText: ({ deaths, getNewCases }) =>
      `Zehn Wochen nach Beginn der Aufzeichnung ist die erste Million Fälle überschritten. ${formatNumber(deaths)} Menschen sind gestorben. Die USA melden an diesem Tag ${formatNumber(getNewCases("US"))} neue Fälle, mehr als jedes andere Land.`,
  },
  {
    date: "2020-12-08",
    focus: [-2, 52],
    travel: 10,
    hold: 5,
    form: "globe",
    title: "Ein Lichtblick",
    getText: ({ deaths }) =>
      `In Coventry wird die 90-jährige Margaret Keenan als erster Mensch nach der Zulassung mit dem Impfstoff von Pfizer geimpft. Bis zu diesem Tag sind ${formatCompact(deaths)} Menschen an oder mit COVID-19 gestorben.`,
    source: {
      label: "NHS England",
      url: "https://www.england.nhs.uk/2020/12/landmark-moment-as-first-nhs-patient-receives-covid-19-vaccination/",
    },
  },
  {
    date: "2021-05-08",
    focus: [79, 22],
    travel: 8,
    hold: 5,
    form: "globe",
    title: "Die Welle in Indien",
    getText: ({ getAverage }) =>
      `Indien meldet im Schnitt ${formatNumber(getAverage("India"))} neue Fälle am Tag. So viele hatte bis dahin kein anderes Land.`,
  },
  {
    date: "2022-01-24",
    focus: [-38, 36],
    travel: 11,
    hold: 5,
    form: "wave",
    title: "Der Höhepunkt",
    lightText: "Die Lichter ordnen sich nach dem Tag ihrer Meldung.",
    getText: ({ worldAverage }) =>
      `Zwei Monate zuvor hat die Weltgesundheitsorganisation die Variante Omikron benannt. Nun werden weltweit im Schnitt ${formatCompact(worldAverage)} neue Fälle am Tag gemeldet, so viele wie nie davor und nie danach.`,
    source: {
      label: "Weltgesundheitsorganisation",
      url: "https://www.who.int/news/item/26-11-2021-classification-of-omicron-(b.1.1.529)-sars-cov-2-variant-of-concern",
    },
  },
  {
    date: "2023-03-09",
    focus: [15, 28],
    travel: 11,
    hold: 12,
    form: "sea",
    title: "Die Aufzeichnung endet",
    lightText: "Vor dir liegen alle Fälle als Meer, darüber die Todesfälle als Sterne.",
    getText: ({ confirmed, deaths }) =>
      `${formatCompact(confirmed)} bestätigte Fälle, rechnerisch einer auf ${Math.round(WORLD_POPULATION / confirmed)} Menschen. ${formatCompact(deaths)} Todesfälle. Viele Infektionen wurden nie erfasst, die wahren Zahlen liegen höher.`,
    source: {
      label: "Vereinte Nationen, Weltbevölkerung",
      url: "https://www.un.org/en/dayof8billion",
    },
  },
];
