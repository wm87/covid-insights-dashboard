import AxeBuilder from "@axe-core/playwright";
import { VIEWS } from "../src/app/dashboardState";
import { expect, openView, test } from "./fixtures";

const WCAG_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

// Fading text would count as low contrast, so everything is checked at rest.
test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const colorScheme of ["light", "dark"] as const) {
  for (const view of VIEWS) {
    test(`${view} meets WCAG AA and fits the screen, ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await openView(page, view, "&country=DE");

      const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
      const summary = violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html ?? ""}`);
      expect(summary).toEqual([]);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    });
  }
}

test("the keyboard reaches the content without passing the navigation", async ({ page }) => {
  await page.goto("./?view=overview");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Zum Inhalt springen" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Daten neu laden" })).toBeFocused();
});
