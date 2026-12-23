import react from "@vitejs/plugin-react";
import { defineConfig, type HtmlTagDescriptor, type Plugin } from "vite";
import { ARCHIVE_FILES } from "./src/domain/archiveFiles.ts";

/**
 * Only for the production build, because the dev server injects inline scripts. Hosts should also
 * send `frame-ancestors 'none'` as a header, which a meta element cannot express.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data:",
  // The page itself, to notice a newer version, and the archive.
  "connect-src 'self' https://raw.githubusercontent.com",
  "base-uri 'none'",
  "form-action 'none'",
  "require-trusted-types-for 'script'",
].join("; ");

function contentSecurityPolicy(): Plugin {
  return {
    name: "content-security-policy",
    apply: "build",
    transformIndexHtml: () => [
      {
        tag: "meta",
        attrs: { "http-equiv": "Content-Security-Policy", content: CONTENT_SECURITY_POLICY },
        injectTo: "head-prepend",
      },
    ],
  };
}

const LATIN_FONTS = /(dm-sans|manrope)-latin-wght-normal.*\.woff2$/;

/** Fetches data and fonts alongside the scripts instead of after them. */
function preloadEssentials(): Plugin {
  const toPreload = (href: string, as: string): HtmlTagDescriptor => ({
    tag: "link",
    attrs: { rel: "preload", as, href, crossorigin: true, referrerpolicy: "no-referrer" },
    injectTo: "head",
  });
  return {
    name: "preload-essentials",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler: (_, { bundle = {} }) => [
        ...Object.values(ARCHIVE_FILES).map((url) => toPreload(url, "fetch")),
        ...Object.keys(bundle)
          .filter((file) => LATIN_FONTS.test(file))
          .map((file) => toPreload(`./${file}`, "font")),
      ],
    },
  };
}

export default defineConfig({
  // Relative URLs, so that the build works on any path, such as a GitHub Pages project site.
  base: "./",
  plugins: [react(), contentSecurityPolicy(), preloadEssentials()],
  // Inlined fonts would be `data:` URLs, which the policy rejects.
  build: { assetsInlineLimit: 0 },
});
