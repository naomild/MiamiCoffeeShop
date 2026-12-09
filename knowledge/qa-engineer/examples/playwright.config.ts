// Example config (docs/playwright-test-runner.md). In the app: playwright.config.ts at the repo root.
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: /.*\.spec\.ts/,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    trace: "on-first-retry",
    timezoneId: "America/New_York", // Miami time for date-keyed sold-out lists
  },
  projects: [
    { name: "mobile-webkit", use: { ...devices["iPhone 13"] } },     // CI only: needs WebKit
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  // In the app: webServer: { command: "npx netlify dev --port 8888", url: "http://localhost:8888", reuseExistingServer: !process.env.CI },
});
