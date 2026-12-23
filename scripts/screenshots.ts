/**
 * Renders the README images from the production build with the real archive.
 * Usage: npm run build && npm run docs:screenshots [-- <directory>]
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium, devices } from "@playwright/test";
import { preview } from "vite";

const SHOTS = [
  { name: "overview-desktop", query: "", height: 940 },
  { name: "trends-desktop", query: "?view=trends&metric=newConfirmed", height: 940 },
  { name: "heatmap-desktop", query: "?view=heatmap&metric=newConfirmed", height: 1010 },
  { name: "world-map-desktop", query: "?view=map", height: 1080 },
  { name: "overview-mobile", query: "?country=DE", height: null },
];

const directory = process.argv[2] ?? "docs/screenshots";
await mkdir(directory, { recursive: true });

const server = await preview({ logLevel: "error", preview: { port: 4320, strictPort: true } });
const browser = await chromium.launch({ channel: process.env["PLAYWRIGHT_CHANNEL"] ?? "chrome" });
try {
  await Promise.all(
    SHOTS.map(async ({ name, query, height }) => {
      const context = await browser.newContext({
        ...(height === null ? devices["Pixel 7"] : { viewport: { width: 1440, height } }),
        locale: "de-DE",
      });
      const page = await context.newPage();
      await page.goto(`http://localhost:4320/${query}`);
      await page.locator(".panel h2").first().waitFor();
      await page.getByRole("progressbar").waitFor({ state: "detached" });
      await page.screenshot({ path: path.join(directory, `${name}.png`), scale: "css" });
    }),
  );
} finally {
  await browser.close();
  await server.close();
}
