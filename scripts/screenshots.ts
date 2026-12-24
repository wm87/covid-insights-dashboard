/**
 * Renders the README images and the social preview from the production build with the real archive.
 * Usage: npm run build && npm run docs:screenshots
 */
import { chromium, devices, type BrowserContextOptions } from "@playwright/test";
import { preview } from "vite";

const desktop = (height: number) => ({ viewport: { width: 1440, height } });

/** The last chapter, in which all lights together become the sea. */
const FINALE = 6;

interface Shot {
  readonly file: string;
  readonly query: string;
  readonly device: BrowserContextOptions;
  /** How many chapters of the story to skip. */
  readonly chapter?: number;
}

const SHOTS: readonly Shot[] = [
  {
    file: "docs/screenshots/story-desktop.png",
    query: "",
    chapter: FINALE,
    device: desktop(860),
  },
  {
    file: "docs/screenshots/lights-countries.png",
    query: "?view=lights",
    device: desktop(940),
  },
  {
    file: "docs/screenshots/lights-map.png",
    query: "?view=lights&form=map&to=2021-05-08",
    device: desktop(940),
  },
  {
    file: "docs/screenshots/overview-desktop.png",
    query: "?country=DE",
    device: desktop(940),
  },
  {
    file: "docs/screenshots/trends-desktop.png",
    query: "?view=trends&metric=newConfirmed",
    device: desktop(940),
  },
  {
    file: "docs/screenshots/heatmap-desktop.png",
    query: "?view=heatmap&metric=newConfirmed",
    device: desktop(1010),
  },
  {
    file: "docs/screenshots/world-map-desktop.png",
    query: "?view=map",
    device: { ...desktop(1080), colorScheme: "dark" },
  },
  {
    file: "docs/screenshots/story-mobile.png",
    query: "",
    chapter: FINALE,
    device: { ...devices["Pixel 7"] },
  },
  // The size that link previews expect.
  {
    file: "public/social-preview.png",
    query: "",
    chapter: FINALE,
    device: { viewport: { width: 1200, height: 630 } },
  },
];

const server = await preview({ logLevel: "error", preview: { port: 4320, strictPort: true } });
const browser = await chromium.launch({ channel: process.env["PLAYWRIGHT_CHANNEL"] ?? "chrome" });
try {
  await Promise.all(
    SHOTS.map(async ({ file, query, device, chapter = 0 }) => {
      const context = await browser.newContext({
        ...device,
        locale: "de-DE",
        // The story then stands still, so the pictures are the same every time.
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      await page.goto(`http://localhost:4320/${query}`);
      await page.locator(".story-text, .lights-panel, .panel h2").first().waitFor();
      // The legend only appears together with the lights.
      if (!query || query.includes("lights")) await page.locator(".light-legend").first().waitFor();
      await page.getByRole("progressbar").waitFor({ state: "detached" });
      for (let skipped = 0; skipped < chapter; skipped += 1) {
        await page.getByRole("button", { name: "Nächstes Kapitel" }).click();
      }
      await page.screenshot({ path: file, scale: "css" });
    }),
  );
} finally {
  await browser.close();
  await server.close();
}
