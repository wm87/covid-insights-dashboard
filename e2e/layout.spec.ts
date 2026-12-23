import { expect, test } from "./fixtures";

/** Around every breakpoint, plus the narrowest width that WCAG 1.4.10 asks for. */
const WIDTHS = [320, 767, 768, 1004, 1023, 1024, 1440];

test("nothing scrolls sideways except for wide tables", async ({ page }, { project }) => {
  test.skip(project.name === "mobile", "The widths are set here, one project is enough.");
  await page.goto("./?view=trends");
  await expect(page.locator(".recharts-surface").first()).toBeVisible();

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    const offenders = await page.evaluate(() =>
      [document.documentElement, ...document.querySelectorAll("body *")]
        .filter((element) => {
          const { overflowX } = getComputedStyle(element);
          const canScroll = element === document.documentElement || /auto|scroll/.test(overflowX);
          return canScroll && element.scrollWidth > element.clientWidth;
        })
        .filter((element) => !element.matches(".table-scroll"))
        .map((element) => element.className || element.tagName),
    );
    expect(offenders, `at ${width} px`).toEqual([]);
  }
});
