import { readFile } from "node:fs/promises";
import { expect, openView, test } from "./fixtures";

test("a filtered view can be shared and survives a reload", async ({ page }) => {
  await page.goto("./?view=overview");
  await page.getByRole("combobox", { name: "Land" }).selectOption("Deutschland");
  await page.getByRole("combobox", { name: "Kennzahl" }).selectOption("Todesfälle");
  await page.getByRole("link", { name: "Verlauf" }).click();
  await expect(page).toHaveURL(/\?view=trends&metric=deaths&country=DE$/);

  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Zeitverlauf" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Land" })).toHaveValue("DE");

  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Übersicht" })).toBeVisible();
});

test("charts draw lines for every compared country", async ({ page }) => {
  await page.goto("./?view=trends&compare=US,IN,DE");
  await expect(page.locator(".recharts-line-curve")).toHaveCount(3);
  await page.locator(".recharts-surface").first().hover();
  await expect(page.locator(".chart .tooltip")).toContainText("Indien");
});

test("the date axis never repeats a label", async ({ page }) => {
  for (const query of ["?view=trends", "?from=2021-08-20"]) {
    await page.goto(`./${query}`);
    const labels = page.locator(".recharts-xAxis-tick-labels text");
    await expect(labels.first()).toBeVisible();
    const texts = await labels.allTextContents();
    expect(texts.length).toBeGreaterThan(1);
    expect(new Set(texts).size, texts.join(" | ")).toBe(texts.length);
  }
});

test("the map leads to the country behind a shape", async ({ page }) => {
  await page.goto("./?view=map");
  await page.locator('[data-shape="076"]').click();
  await expect(page).toHaveURL(/country=BR/);
  await expect(page.getByRole("combobox", { name: "Land" })).toHaveValue("BR");
});

test("the export contains the chosen country and period", async ({ page }) => {
  await page.goto("./?country=DE&from=2021-09-01");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Als CSV exportieren" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("covid-insights-de-2021-09-01-2021-09-03.csv");
  const lines = (await readFile(await download.path(), "utf8")).split("\r\n");
  expect(lines).toHaveLength(4);
  expect(lines[1]).toMatch(/^2021-09-01,Germany,\d+,\d+,\d+,,$/);
});

test("no request leaves the page except for the archive", async ({ page }) => {
  const origins = new Set<string>();
  page.on("request", (request) => {
    if (request.url().startsWith("http")) origins.add(new URL(request.url()).origin);
  });
  await page.goto("./?view=overview");
  await expect(page.getByRole("heading", { name: "Bestätigte Fälle", exact: true })).toBeVisible();
  expect([...origins].sort()).toEqual(
    [new URL(page.url()).origin, "https://raw.githubusercontent.com"].sort(),
  );
});

test("the whole frame of a search field reacts to a click", async ({ page }) => {
  await openView(page, "countries");
  const search = page.getByRole("searchbox");
  const box = await search.boundingBox();
  if (!box) throw new Error("The search field has no size.");
  expect(box.height).toBeGreaterThanOrEqual(40);
  // On the icon, near the lower edge.
  await page.mouse.click(box.x + 16, box.y + box.height - 3);
  await expect(search).toBeFocused();
});
