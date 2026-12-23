/**
 * Renders the README images and the social preview from the production build with the real archive.
 * Usage: npm run build && npm run docs:screenshots
 */
import { chromium, devices } from "@playwright/test";
import { preview } from "vite";

const desktop = (height: number) => ({ viewport: { width: 1440, height } });

const SHOTS = [
  { file: "docs/screenshots/overview-desktop.png", query: "", device: desktop(940) },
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
  { file: "docs/screenshots/world-map-desktop.png", query: "?view=map", device: desktop(1080) },
  {
    file: "docs/screenshots/overview-mobile.png",
    query: "?country=DE",
    device: devices["Pixel 7"],
  },
  // The size that link previews expect.
  {
    file: "public/social-preview.png",
    query: "",
    device: { viewport: { width: 1200, height: 630 } },
  },
];

const server = await preview({ logLevel: "error", preview: { port: 4320, strictPort: true } });
const browser = await chromium.launch({ channel: process.env["PLAYWRIGHT_CHANNEL"] ?? "chrome" });
try {
  await Promise.all(
    SHOTS.map(async ({ file, query, device }) => {
      const context = await browser.newContext({ ...device, locale: "de-DE" });
      const page = await context.newPage();
      await page.goto(`http://localhost:4320/${query}`);
      await page.locator(".panel h2").first().waitFor();
      await page.getByRole("progressbar").waitFor({ state: "detached" });
      await page.screenshot({ path: file, scale: "css" });
    }),
  );
} finally {
  await browser.close();
  await server.close();
}
