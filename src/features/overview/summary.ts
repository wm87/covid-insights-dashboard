import { getTrend, getValueAt, rankCountries } from "../../domain/analytics";
import type { CovidDataset, DateRange } from "../../domain/types";
import { formatCompact, formatDate } from "../../lib/format";

/** Below this there was no wave worth mentioning, only single cases. */
const SMALLEST_WAVE = 1;

/** Says in plain words what the figures below mean. Every number comes from the archive. */
export function summarize(
  dataset: CovidDataset,
  range: DateRange,
  archiveName: string | null,
): string[] {
  const confirmed = getValueAt(dataset, "confirmed", range.toIndex, archiveName);
  const deaths = getValueAt(dataset, "deaths", range.toIndex, archiveName);
  const sentences = [
    `Bis zum ${formatDate(range.to)} sind ${formatCompact(confirmed)} Fälle bestätigt und ${formatCompact(deaths)} Todesfälle erfasst.`,
  ];

  const peak = getTrend(dataset, "newConfirmed", range, archiveName).reduce<{
    date: string;
    average: number;
  } | null>(
    (highest, { date, average }) =>
      average !== null && average > (highest?.average ?? 0) ? { date, average } : highest,
    null,
  );
  if (peak && peak.average >= SMALLEST_WAVE) {
    sentences.push(
      `Am stärksten war die Welle um den ${formatDate(peak.date)}: Damals kamen im Schnitt ${formatCompact(Math.round(peak.average))} neue Fälle am Tag dazu.`,
    );
  }

  if (archiveName !== null) {
    const ranking = rankCountries(dataset, "confirmed", range.toIndex);
    const rank = ranking.find((entry) => entry.archiveName === archiveName)?.rank;
    if (rank !== undefined) {
      sentences.push(
        `Nach der Zahl der bestätigten Fälle ist das Platz ${rank} von ${ranking.length}.`,
      );
    }
  }
  return sentences;
}
