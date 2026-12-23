import AxeBuilder from "@axe-core/playwright";
import { VIEWS } from "../src/app/dashboardState";
import { expect, test } from "./fixtures";

const WCAG_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

for (const view of VIEWS) {
  test(`${view} meets WCAG AA and fits the screen`, async ({ page }) => {
    await page.goto(`./?view=${view}&country=DE`);
    await expect(page.locator(".panel").first()).toBeVisible();
    await expect(page.getByRole("progressbar")).toHaveCount(0);

    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
    const summary = violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html ?? ""}`);
    expect(summary).toEqual([]);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}

test("the keyboard reaches the content without passing the navigation", async ({ page }) => {
  await page.goto("./");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Zum Inhalt springen" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Daten neu laden" })).toBeFocused();
});
