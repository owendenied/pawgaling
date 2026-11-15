import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Vite 8 reads the @/* alias from tsconfig.json itself.
    tsconfigPaths: true,
    alias: {
      // Next.js resolves "server-only" itself; tests of server modules get
      // its empty stand-in.
      "server-only": "next/dist/compiled/server-only/empty.js",
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "jsdom",
          // Unit tests sit next to the code they test (scripts too);
          // tests/e2e is Playwright's.
          include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.mjs"],
          exclude: ["src/**/*.browser.test.{ts,tsx}"],
          setupFiles: ["./vitest.setup.ts"],
        },
      },
      {
        extends: true,
        test: {
          // For code that needs real browser APIs (WebCodecs, canvas).
          name: "browser",
          include: ["src/**/*.browser.test.{ts,tsx}"],
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: "chromium" }],
          },
        },
      },
      {
        extends: true,
        test: {
          // Row-level security tests against the linked Supabase project.
          // Opt-in (pnpm test:db): they need the keys in .env.local.
          name: "db",
          environment: "node",
          include: ["tests/db/**/*.test.ts"],
          env: loadEnv("test", process.cwd(), ""),
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
