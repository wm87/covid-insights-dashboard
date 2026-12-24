import type { BrowserContext } from "@playwright/test";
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

/** Counts the pixels in one line of the picture that are clearly lighter than both neighbours. */
async function countLightLines(context: BrowserContext, picture: Buffer): Promise<number> {
  const reader = await context.newPage();
  const lines = await reader.evaluate(
    async (data) => {
      const image = await createImageBitmap(await (await fetch(data)).blob());
      const canvas = new OffscreenCanvas(image.width, image.height).getContext("2d");
      if (!canvas) throw new Error("The browser cannot read the picture.");
      canvas.drawImage(image, 0, 0);
      const { data: channels } = canvas.getImageData(0, image.height / 2, image.width, 1);
      const brightness = Array.from({ length: image.width }, (_, pixel) =>
        channels.slice(4 * pixel, 4 * pixel + 3).reduce((sum, channel) => sum + channel, 0),
      );
      return brightness.filter(
        (value, pixel) =>
          value > (brightness[pixel - 1] ?? Infinity) + 12 &&
          value > (brightness[pixel + 1] ?? Infinity) + 12,
      ).length;
    },
    `data:image/png;base64,${picture.toString("base64")}`,
  );
  await reader.close();
  return lines;
}

/** Windows often enlarges by these factors, so that the edges of the weeks miss the whole pixels. */
for (const deviceScaleFactor of [1.25, 1.5]) {
  test.describe(`on a screen with ${deviceScaleFactor} pixels per unit`, () => {
    test.use({ deviceScaleFactor, viewport: { width: 768, height: 1024 } });

    test("the heatmap has no light lines between the weeks", async ({ page, context }) => {
      await page.goto("./?view=heatmap");
      const cells = page.locator(".heatmap tbody tr").first().locator("td");
      await expect(cells.first()).toBeVisible();
      const first = await cells.first().boundingBox();
      const last = await cells.last().boundingBox();
      if (!first || !last) throw new Error("The heatmap has no cells.");
      const picture = await page.screenshot({
        clip: { ...first, width: last.x + last.width - first.x },
      });
      expect(await countLightLines(context, picture)).toBe(0);
    });
  });
}

test("the way to the lights has words where there is room", async ({ page }, { project }) => {
  test.skip(project.name === "mobile", "The widths are set here, one project is enough.");
  await openView(page, "story");
  const words = page.getByText("Lichter formen", { exact: true });
  for (const [width, hasWords] of [
    [375, false],
    [768, true],
    [1440, true],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(async () => ((await words.boundingBox())?.width ?? 0) > 60, { message: `${width} px` })
      .toBe(hasWords);
  }
});
