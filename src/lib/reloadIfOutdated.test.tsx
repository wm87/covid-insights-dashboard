import { beforeEach, expect, it, vi } from "vitest";
import { reloadIfOutdated } from "./reloadIfOutdated";

const failure = new TypeError("Failed to fetch dynamically imported module");
const loadMissingChunk = reloadIfOutdated(() => Promise.reject(failure));

beforeEach(() => {
  document.head.innerHTML = '<script type="module" src="./assets/index-new.js"></script>';
});

it("hands over what was loaded without asking for the version", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  await expect(reloadIfOutdated(() => Promise.resolve("view"))()).resolves.toBe("view");
  expect(fetch).not.toHaveBeenCalled();
});

it("reports the failure if the page is up to date, because a reload would not help", async () => {
  const page = '<script type="module" src="./assets/index-new.js"></script>';
  vi.stubGlobal("fetch", () => Promise.resolve(new Response(page)));
  await expect(loadMissingChunk()).rejects.toBe(failure);
});

it.each([
  ["offline", () => Promise.reject(new TypeError("Failed to fetch"))],
  ["during an outage", () => Promise.resolve(new Response("", { status: 503 }))],
])("keeps the page %s, where a reload would lose it", async (_, fetch) => {
  vi.stubGlobal("fetch", fetch);
  await expect(loadMissingChunk()).rejects.toBe(failure);
});
