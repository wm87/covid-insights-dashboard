import { test as base, expect, type Page } from "@playwright/test";
import type { View } from "../src/app/dashboardState";
import { findFixtureCsv } from "../src/test/archiveFixture";

/**
 * Serves the small test archive instead of GitHub, and fails a test on any console error. That
 * includes violations of the content security policy.
 */
export const test = base.extend<{ archive: undefined; expectedProblem: RegExp | null }>({
  /** For tests that provoke a failure. All other console errors still count. */
  expectedProblem: [null, { option: true }],
  archive: [
    async ({ page, expectedProblem }, use) => {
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
      expect(problems.filter((problem) => !expectedProblem?.test(problem))).toEqual([]);
    },
    { auto: true },
  ],
});

/** Opens a view and waits until it shows data. */
export async function openView(page: Page, view: View, query = ""): Promise<void> {
  await page.goto(`./?view=${view}${query}`);
  await expect(page.locator(".story-text, .lights-panel, .panel").first()).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveCount(0);
}

export { expect };
