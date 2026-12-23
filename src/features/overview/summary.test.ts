import { describe, expect, it } from "vitest";
import { resolveDateRange } from "../../domain/analytics";
import { buildDataset, parseCumulativeCsv } from "../../domain/parseArchive";
import { createArchiveCsv } from "../../test/archiveFixture";
import { summarize } from "./summary";

const dataset = buildDataset({
  confirmed: parseCumulativeCsv(createArchiveCsv("confirmed")),
  deaths: parseCumulativeCsv(createArchiveCsv("deaths")),
  recovered: parseCumulativeCsv(createArchiveCsv("recovered")),
});
const range = resolveDateRange(dataset.dates, null, null);

describe("summarize", () => {
  it("explains a country in plain words", () => {
    const [state, wave, rank] = summarize(dataset, range, "Germany");
    expect(state).toBe(
      "Bis zum 3. Sept. 2021 sind 274.000 Fälle bestätigt und 2.740 Todesfälle erfasst.",
    );
    expect(wave).toMatch(/^Am stärksten war die Welle um den .* 2\.000 neue Fälle am Tag dazu\.$/);
    expect(rank).toBe("Nach der Zahl der bestätigten Fälle ist das Platz 5 von 11.");
  });

  it("does not rank the world", () => {
    expect(summarize(dataset, range, null)).toHaveLength(2);
  });

  it("does not call single cases a wave", () => {
    const beforeFirstCase = resolveDateRange(dataset.dates, null, "2021-08-01");
    const sentences = summarize(dataset, beforeFirstCase, "Tonga").join(" ");
    expect(sentences).not.toContain("Welle");
  });
});
