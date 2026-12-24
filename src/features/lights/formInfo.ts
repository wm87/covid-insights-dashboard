import type { LightForm } from "../../lights/forms";

interface FormInfo {
  readonly form: LightForm;
  readonly label: string;
  /** How to read the picture. */
  readonly explanation: string;
}

export const FORM_INFO: readonly FormInfo[] = [
  {
    form: "globe",
    label: "Globus",
    explanation:
      "Jedes Licht liegt in seinem Land. Wo genau, ist Zufall, denn das Archiv nennt keine Orte. Zum Drehen ziehen.",
  },
  {
    form: "map",
    label: "Karte",
    explanation:
      "Jedes Licht liegt in seinem Land. Wo genau, ist Zufall, denn das Archiv nennt keine Orte.",
  },
  {
    form: "wave",
    label: "Welle",
    explanation:
      "Von links nach rechts vergeht die Zeit. Je höher die Welle, desto mehr Fälle kamen am Tag dazu, im Schnitt über sieben Tage.",
  },
  {
    form: "countries",
    label: "Länder",
    explanation:
      "Jede Scheibe ist ein Land, ihre Fläche zeigt die Zahl der Fälle. Innen liegt der Anfang, außen das Ende, wie bei den Jahresringen eines Baumes.",
  },
  {
    form: "sea",
    label: "Meer",
    explanation: "Alle Lichter zusammen. Die Sterne darüber stehen für die Todesfälle.",
  },
];
