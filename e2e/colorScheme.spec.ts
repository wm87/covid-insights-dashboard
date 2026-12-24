import type { Page } from "@playwright/test";
import { expect, openView, test } from "./fixtures";

const LIGHT = "rgb(245, 247, 251)";
const DARK = "rgb(11, 15, 31)";

const getSwitch = (page: Page) => page.getByRole("button", { name: "Dunkles Design" });
const getCountryColor = (page: Page) =>
  page
    .locator(".map-country[style]")
    .first()
    .evaluate((country) => getComputedStyle(country).fill);

test("a choice counts more than the device and outlasts a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openView(page, "map");
  await expect(page.locator("html")).toHaveCSS("background-color", LIGHT);
  await expect(getSwitch(page)).toHaveAttribute("aria-pressed", "false");
  const lightCountry = await getCountryColor(page);

  await getSwitch(page).click();
  await expect(getSwitch(page)).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveCSS("background-color", DARK);
  // The map calculates its colours itself, so it has to follow the switch as well.
  await expect.poll(() => getCountryColor(page)).not.toBe(lightCountry);

  await page.reload({ waitUntil: "commit" });
  // Known before the app has started, so that the light colours never flash up.
  await page.waitForSelector("body", { state: "attached" });
  await expect(page.locator("html")).toHaveAttribute("data-scheme", "dark");
  await expect(getSwitch(page)).toHaveAttribute("aria-pressed", "true");

  // Back to what the device says: from now on it decides again.
  await getSwitch(page).click();
  await expect(page.locator("html")).toHaveCSS("background-color", LIGHT);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveCSS("background-color", DARK);
  await expect(getSwitch(page)).toHaveAttribute("aria-pressed", "true");
});

test("the story stays dark, and still hears about a choice in another tab", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await openView(page, "story");
  await expect(getSwitch(page)).toHaveCount(0);

  const otherTab = await context.newPage();
  await otherTab.emulateMedia({ colorScheme: "dark" });
  await otherTab.goto("./?view=sources");
  await getSwitch(otherTab).click();
  await expect(otherTab.locator("html")).toHaveCSS("background-color", LIGHT);

  await expect(page.locator("html")).toHaveAttribute("data-scheme", "light");
  await expect(page.locator("html")).toHaveCSS("background-color", DARK);
  await page.goto("./?view=sources");
  await expect(page.locator("html")).toHaveCSS("background-color", LIGHT);
});
