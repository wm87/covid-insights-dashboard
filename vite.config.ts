import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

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
  "connect-src https://raw.githubusercontent.com",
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

export default defineConfig({
  // Relative URLs, so that the build works on any path, such as a GitHub Pages project site.
  base: "./",
  plugins: [react(), contentSecurityPolicy()],
  // Inlined fonts would be `data:` URLs, which the policy rejects.
  build: { assetsInlineLimit: 0 },
});
