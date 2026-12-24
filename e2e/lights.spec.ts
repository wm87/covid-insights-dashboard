import type { Page } from "@playwright/test";
import { expect, openView, test } from "./fixtures";

/** The size of the compressed picture between text and controls. An even area has almost none. */
async function getDetail(page: Page): Promise<number> {
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const clip = { x: width / 2 - 100, y: height * 0.35, width: 200, height: 150 };
  return (await page.screenshot({ clip })).length;
}

test("the lights take every form, and the address keeps it", async ({ page }) => {
  await openView(page, "lights");
  const canDraw = (await page.getByText("kann die Lichter nicht zeichnen").count()) === 0;
  for (const [name, form] of [
    ["Globus", "globe"],
    ["Karte", "map"],
    ["Welle", "wave"],
    ["Meer", "sea"],
  ] as const) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`form=${form}`));
    if (canDraw) await expect.poll(() => getDetail(page)).toBeGreaterThan(9_000);
  }
});

test("a link leads to one country on one day", async ({ page }) => {
  await openView(page, "lights", "&country=DE&to=2021-08-10");
  await expect(page.getByText(/^Deutschland: /)).toContainText("10. Aug. 2021");
  await expect(page.getByRole("slider", { name: "Tag" })).toHaveAttribute(
    "aria-valuetext",
    "10. Aug. 2021",
  );
});

test("the overview leads to the lights of the same country", async ({ page }) => {
  await openView(page, "overview", "&country=DE");
  await page.getByRole("link", { name: "Deutschland als Lichtermeer ansehen" }).click();
  await expect(page.getByText(/^Deutschland: /)).toBeVisible();
});

test("the picture can be saved", async ({ page }) => {
  await openView(page, "lights");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Bild speichern" }).click();
  expect((await download).suggestedFilename()).toBe("covid-insights-lichtermeer.png");
});

test("the film leads to the lights and back", async ({ page }) => {
  await openView(page, "story");
  const link = page.getByRole("link", { name: "Lichter formen" });
  test.skip((await link.count()) === 0, "This browser cannot draw the lights.");
  await link.click();
  await expect(page.getByRole("heading", { level: 1, name: "Lichtermeer" })).toBeVisible();
  await page.getByRole("link", { name: "Zeitreise" }).click();
  await expect(page.getByRole("heading", { name: "Es beginnt leise" })).toBeVisible();
});
