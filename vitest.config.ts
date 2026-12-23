import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    restoreMocks: true,
    unstubGlobals: true,
    projects: [
      {
        extends: true,
        test: { name: "logic", environment: "node", include: ["src/**/*.test.ts"] },
      },
      {
        extends: true,
        test: {
          name: "ui",
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
          setupFiles: ["src/test/setup.ts"],
          // Has to be longer than the waiting for a single element, see `src/test/setup.ts`.
          testTimeout: 20_000,
        },
      },
    ],
    coverage: {
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/main.tsx", "src/test/**", "src/types/**"],
      reporter: ["text", "html"],
      // Branches include the fallbacks that `noUncheckedIndexedAccess` demands but data never hits.
      thresholds: { branches: 80, functions: 90, lines: 90, statements: 90 },
    },
  },
});
