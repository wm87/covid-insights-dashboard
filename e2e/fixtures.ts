import { test as base, expect } from "@playwright/test";
import { findFixtureCsv } from "../src/test/archiveFixture";

/**
 * Serves the small test archive instead of GitHub, and fails a test on any console error. That
 * includes violations of the content security policy.
 */
export const test = base.extend<{ archive: undefined }>({
  archive: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text().slice(0, 300));
      });
      await page.route("https://raw.githubusercontent.com/**", (route) =>
        route.fulfill({
          body: findFixtureCsv(route.request().url()) ?? "",
          contentType: "text/plain",
          headers: { "access-control-allow-origin": "*" },
        }),
      );
      await use(undefined);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
