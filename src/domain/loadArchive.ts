import { ArchiveError } from "./ArchiveError";
import { ARCHIVE_FILES } from "./archiveFiles";
import { buildDataset, parseCumulativeCsv } from "./parseArchive";
import type { CovidDataset } from "./types";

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
  const load = async (url: string) => parseCumulativeCsv(await fetchText(url, signal));
  const [confirmed, deaths, recovered] = await Promise.all([
    load(ARCHIVE_FILES.confirmed),
    load(ARCHIVE_FILES.deaths),
    load(ARCHIVE_FILES.recovered),
  ]);
  return buildDataset({ confirmed, deaths, recovered });
}
