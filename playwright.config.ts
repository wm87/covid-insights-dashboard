import { defineConfig, devices } from "@playwright/test";

const isCi = Boolean(process.env["CI"]);
const PORT = 4319;

/** CI installs Playwright's Chromium. Locally the installed Chrome is used, nothing is downloaded. */
const channel = process.env["PLAYWRIGHT_CHANNEL"] ?? (isCi ? undefined : "chrome");
const browser = channel === undefined ? {} : { channel };

export default defineConfig({
  testDir: "e2e",
  forbidOnly: isCi,
  fullyParallel: true,
  reporter: isCi ? [["github"], ["html", { open: "never" }]] : "list",
  retries: isCi ? 1 : 0,
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "de-DE",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], ...browser } },
    { name: "mobile", use: { ...devices["Pixel 7"], ...browser } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: false,
  },
});
