import { defineConfig, devices } from "@playwright/test";

// End-to-end tests (npm run e2e). Every /api request is answered inside the
// test with page.route, so no backend or database is needed: only the Vite
// dev server, which Playwright starts (or reuses if one is already running).
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
    launchOptions: {
      // Battles start sound on a click; allow it without extra gestures.
      args: ["--autoplay-policy=no-user-gesture-required"]
    }
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000
  }
});
