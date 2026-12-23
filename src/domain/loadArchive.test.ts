import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findFixtureCsv } from "../test/archiveFixture";
import { loadArchive } from "./loadArchive";

const fetchMock = vi.fn<(url: string) => Promise<Response>>();
const respondWithFixture = (url: string) => Promise.resolve(new Response(findFixtureCsv(url)));

/** Runs the pending retries without waiting for them. */
async function settle<Result>(promise: Promise<Result>): Promise<PromiseSettledResult<Result>> {
  const [[result]] = await Promise.all([Promise.allSettled([promise]), vi.runAllTimersAsync()]);
  return result;
}

describe("loadArchive", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock.mockReset().mockImplementation(respondWithFixture);
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("loads the three files from one pinned commit", async () => {
    const dataset = await loadArchive(new AbortController().signal);
    expect(dataset.dates).toHaveLength(40);
    expect(dataset.countries).toHaveLength(11);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    for (const [url] of fetchMock.mock.calls) expect(url).toMatch(/\/COVID-19\/[0-9a-f]{40}\//);
  });

  it("retries after a transient server error", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
    const result = await settle(loadArchive(new AbortController().signal));
    expect(result.status).toBe("fulfilled");
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("gives up after three attempts per file", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const result = await settle(loadArchive(new AbortController().signal));
    expect(result).toMatchObject({ status: "rejected", reason: { kind: "network" } });
    expect(fetchMock).toHaveBeenCalledTimes(9);
  });

  it("does not repeat a request that cannot succeed", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response(null, { status: 404 })));
    const result = await settle(loadArchive(new AbortController().signal));
    expect(result).toMatchObject({ status: "rejected", reason: { kind: "http" } });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("stops when it is aborted, also while waiting for a retry", async () => {
    const controller = new AbortController();
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const loading = Promise.allSettled([loadArchive(controller.signal)]);
    await vi.advanceTimersByTimeAsync(100);
    controller.abort();
    const [result] = await loading;
    expect(result).toMatchObject({ status: "rejected", reason: { name: "AbortError" } });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
