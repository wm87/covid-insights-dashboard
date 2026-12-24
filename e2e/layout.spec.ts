import { VIEWS } from "../src/app/dashboardState";
import { expect, openView, test } from "./fixtures";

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

/** WCAG 2.5.8. */
const MIN_TARGET_SIZE = 24;

for (const view of VIEWS) {
  test(`${view} is easy to tap and keeps labels in place`, async ({ page }, { project }) => {
    test.skip(project.name === "mobile", "The widths are set here, one project is enough.");
    await openView(page, view, "&metric=newConfirmed");
    const picker = page.getByText("Länder wählen");
    if ((await picker.count()) > 0) await picker.click();

    for (const width of [320, 360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const problems = await page.evaluate((minimum) => {
        const isVisible = (element: Element) => element.getClientRects().length > 0;
        const describe = (element: Element) => element.textContent.trim() || element.tagName;

        const tooSmall = [
          ...document.querySelectorAll("button, summary, select, input, nav a, .text-link"),
        ]
          .filter(isVisible)
          .map((element) => element.closest(".checkbox") ?? element)
          .filter((element) => {
            const { width: inline, height: block } = element.getBoundingClientRect();
            return inline < minimum || block < minimum;
          })
          .map((element) => `too small: ${describe(element)}`);

        // The stage hides what is too wide, so there is no scroll bar that would give it away.
        const cutOff = [...document.querySelectorAll("main :is(button, select, input, a)")]
          .filter((element) => element.checkVisibility() && !element.closest(".table-scroll"))
          .filter((element) => {
            const { left, right } = element.getBoundingClientRect();
            return left < -1 || right > window.innerWidth + 1;
          })
          .map((element) => `cut off: ${describe(element)}`);

        const spilling = [...document.querySelectorAll("nav a span")]
          .filter(isVisible)
          .filter((label) => {
            const inner = label.getBoundingClientRect();
            const outer = label.closest("a")?.getBoundingClientRect() ?? inner;
            return inner.left < outer.left || inner.right > outer.right;
          })
          .map((label) => `spills over: ${describe(label)}`);

        return [...tooSmall, ...cutOff, ...spilling];
      }, MIN_TARGET_SIZE);
      expect(problems, `at ${width} px`).toEqual([]);
    }
  });
}

test("the metric cards always form complete rows", async ({ page }, { project }) => {
  test.skip(project.name === "mobile", "The widths are set here, one project is enough.");
  await page.goto("./?view=overview");
  const cards = page.locator(".metric-card");
  await expect(cards).toHaveCount(4);

  for (const width of [...WIDTHS, 375, 820, 900]) {
    await page.setViewportSize({ width, height: 900 });
    const tops = await cards.evaluateAll((all) =>
      all.map((card) => card.getBoundingClientRect().y),
    );
    const firstRow = tops.filter((top) => top === tops[0]).length;
    expect([1, 2, 4], `at ${width} px`).toContain(firstRow);
  }
});

test("a tablet leaves enough room for the content", async ({ page }, { project }) => {
  test.skip(project.name === "mobile", "The width is set here, one project is enough.");
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("./?view=map");
  await expect(page.locator(".world-map svg")).toBeVisible();

  const main = await page.locator("main").boundingBox();
  expect(main?.width).toBeGreaterThan(600);

  const play = await page.getByRole("button", { name: "Abspielen" }).boundingBox();
  const date = await page.locator("output").boundingBox();
  const middle = (box: typeof play) => (box ? box.y + box.height / 2 : NaN);
  expect(Math.abs(middle(play) - middle(date))).toBeLessThan(4);
});

/** Weeks in the real archive. The test archive is too short to fill the heatmap. */
const ARCHIVE_WEEKS = 164;
/** Media queries ignore the scroll bar of a desktop window, although it takes up room. */
const SCROLLBAR_WIDTH = 17;

test("the heatmap shows the whole archive from tablet size on", async ({ page }, { project }) => {
  test.skip(project.name === "mobile", "The widths are set here, one project is enough.");
  await page.goto("./?view=heatmap");
  await expect(page.locator(".heatmap")).toBeVisible();
  await page.locator(".heatmap").evaluate((table, weeks) => {
    table.style.setProperty("--columns", String(weeks));
  }, ARCHIVE_WEEKS);

  for (const scrollbar of [0, SCROLLBAR_WIDTH]) {
    await page.locator("body").evaluate((body, inset) => {
      body.style.paddingInlineEnd = `${inset}px`;
    }, scrollbar);
    for (let width = 768; width <= 1600; width += 32) {
      await page.setViewportSize({ width, height: 900 });
      // The navigation turns into a rail shortly after the window has become narrow.
      await expect
        .poll(
          () =>
            page
              .locator(".table-scroll")
              .evaluate((element) => element.scrollWidth - element.clientWidth),
          { message: `at ${width} px with a ${scrollbar} px scroll bar`, timeout: 8_000 },
        )
        .toBe(0);
    }
  }
});
