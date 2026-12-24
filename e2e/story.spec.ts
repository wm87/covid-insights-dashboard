import { expect, openView, test } from "./fixtures";

test("the site opens with a story that plays and can be stopped", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 2, name: "Es beginnt leise" })).toBeVisible();
  // The test archive begins in 2021, so the first chapters share a day. The chapter tells the time.
  await expect(page.getByRole("heading", { level: 2, name: "Eine Pandemie" })).toBeVisible({
    timeout: 20_000,
  });
  await page.getByRole("button", { name: "Anhalten" }).click();
  await expect(page.getByRole("button", { name: "Abspielen" })).toBeVisible();
});

test("the globe is drawn and turns with the pointer", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openView(page, "story");
  // Whichever of the two this browser can draw: the lights or the simpler globe.
  const box = await page.locator(".light-canvas, .story-globe").boundingBox();
  if (!box) throw new Error("The globe has no size.");
  const isWide = box.width > 700;
  const x = box.x + box.width * (isWide ? 0.75 : 0.5);
  const y = box.y + box.height * (isWide ? 0.3 : 0.2);
  const clip = { x: x - 60, y: y - 60, width: 120, height: 120 };
  const takePicture = async () => (await page.screenshot({ clip })).toString("base64");
  await expect(page.locator(".light-legend, .story-globe").first()).toBeVisible();
  const before = await takePicture();
  // An even area would shrink to a few hundred bytes.
  expect(before.length).toBeGreaterThan(2_000);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 90, y, { steps: 5 });
  await page.mouse.up();
  await expect.poll(takePicture).not.toBe(before);
});

test("nobody is moved who prefers stillness", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openView(page, "story");
  await expect(page.getByRole("button", { name: "Abspielen" })).toBeVisible();
  await page.getByRole("button", { name: "Nächstes Kapitel" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Eine Pandemie" })).toBeVisible();
});

test("everything important fits on one screen", async ({ page }, { project }) => {
  test.skip(project.name === "mobile", "The sizes are set here, one project is enough.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openView(page, "story");
  const next = page.getByRole("button", { name: "Nächstes Kapitel" });
  const titles = new Set<string>();
  for (;;) {
    const title = await page.getByRole("heading", { level: 2 }).innerText();
    titles.add(title);
    for (const [width, height] of [
      [320, 640],
      [360, 740],
      [390, 844],
      [768, 1024],
      [1024, 768],
      [1366, 620],
      [1440, 900],
    ] as const) {
      await page.setViewportSize({ width, height });
      const explore = await page.getByRole("link", { name: "Selbst erkunden" }).boundingBox();
      const navigation = await page.getByRole("navigation").boundingBox();
      const isBottomBar = (navigation?.width ?? 0) === width;
      const limit = isBottomBar ? (navigation?.y ?? 0) : height;
      const bottom = (explore?.y ?? Infinity) + (explore?.height ?? 0);
      expect(bottom, `${title} at ${width} x ${height}`).toBeLessThanOrEqual(limit);
    }
    if ((await next.getAttribute("aria-disabled")) === "true") break;
    await next.click();
  }
  expect(titles.size).toBe(7);
});

test("the arrow keys move the slider day by day", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openView(page, "story");
  const slider = page.getByRole("slider", { name: "Zeitpunkt" });
  await slider.focus();
  for (let day = 1; day <= 30; day += 1) {
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveValue(String(day));
  }
});

test("every file is loaded only once", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(new URL(request.url()).pathname));
  await openView(page, "story");
  expect(requests.filter((path) => path.endsWith(".csv"))).toHaveLength(3);
  expect(requests).toHaveLength(new Set(requests).size);
});
