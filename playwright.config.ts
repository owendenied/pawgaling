import { defineConfig, devices } from "@playwright/test";

import { DEMO_COOKIE } from "./src/lib/auth/access";

// Set PORT to test while another server is using 3000; `next start` and
// `next dev` read the same variable.
const PORT = Number(process.env.PORT ?? 3000);
const baseURL = `http://localhost:${PORT}`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 1 : undefined,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    // Every test starts in demo mode (the sample pets), so screens work
    // the same with or without Supabase. Auth tests clear it.
    storageState: {
      cookies: [
        {
          name: DEMO_COOKIE,
          value: "1",
          domain: "localhost",
          path: "/",
          expires: -1,
          httpOnly: true,
          secure: false,
          sameSite: "Lax",
        },
      ],
      origins: [],
    },
  },
  // Mobile first: every test runs on an Android phone, an iPhone (WebKit,
  // the engine behind every iPhone browser) and a desktop screen.
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "iphone", use: { ...devices["iPhone 15"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    // CI tests the production build from the step before; the dev server
    // is quicker to start locally and is reused if it's already running.
    command: isCI ? "pnpm start" : "pnpm dev",
    url: baseURL,
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
});
