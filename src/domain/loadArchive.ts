import { ArchiveError } from "./ArchiveError";
import { buildDataset, parseCumulativeCsv } from "./parseArchive";
import type { CovidDataset } from "./types";

/** The final commit of the discontinued archive. Pinning it keeps every load reproducible. */
const ARCHIVE_COMMIT = "4360e50239b4eb6b22f3a1759323748f36752177";
const ARCHIVE_ROOT = `https://raw.githubusercontent.com/CSSEGISandData/COVID-19/${ARCHIVE_COMMIT}/csse_covid_19_data/csse_covid_19_time_series`;

const MAX_ATTEMPTS = 3;
const ATTEMPT_TIMEOUT_MS = 20_000;
const FIRST_RETRY_DELAY_MS = 500;

function delay(milliseconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, milliseconds);
    signal.addEventListener("abort", abort, { once: true });
  });
}

async function fetchOnce(url: string, signal: AbortSignal): Promise<string> {
  let response: Response;
  try {
    response = await fetch(url, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.any([signal, AbortSignal.timeout(ATTEMPT_TIMEOUT_MS)]),
    });
    if (response.ok) return await response.text();
  } catch (cause) {
    signal.throwIfAborted();
    throw new ArchiveError("network", "Das Datenarchiv ist nicht erreichbar.", { cause });
  }
  const isTransient = response.status === 429 || response.status >= 500;
  throw new ArchiveError(
    isTransient ? "network" : "http",
    `Das Datenarchiv antwortet mit einem Fehler (HTTP ${response.status}).`,
  );
}

/** Retries network failures and transient server errors. Other failures would only repeat. */
async function fetchText(url: string, signal: AbortSignal): Promise<string> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await fetchOnce(url, signal);
    } catch (error) {
      const canRetry = error instanceof ArchiveError && error.kind === "network";
      if (!canRetry || attempt === MAX_ATTEMPTS) throw error;
      await delay(FIRST_RETRY_DELAY_MS * 2 ** (attempt - 1), signal);
    }
  }
}

export async function loadArchive(signal: AbortSignal): Promise<CovidDataset> {
  const load = async (name: string) =>
    parseCumulativeCsv(
      await fetchText(`${ARCHIVE_ROOT}/time_series_covid19_${name}_global.csv`, signal),
    );
  const [confirmed, deaths, recovered] = await Promise.all([
    load("confirmed"),
    load("deaths"),
    load("recovered"),
  ]);
  return buildDataset({ confirmed, deaths, recovered });
}
