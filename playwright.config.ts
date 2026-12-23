import { defineConfig, devices } from "@playwright/test";

const isCi = Boolean(process.env["CI"]);
const PORT = 4319;
/** The path of the project site on GitHub Pages, so that the tests see the same URLs. */
const SITE_URL = `http://localhost:${PORT}/covid-insights-dashboard/`;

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
    baseURL: SITE_URL,
    locale: "de-DE",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], ...browser } },
    { name: "mobile", use: { ...devices["Pixel 7"], ...browser } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --base ${new URL(SITE_URL).pathname} --port ${PORT} --strictPort`,
    url: SITE_URL,
    reuseExistingServer: false,
  },
});
