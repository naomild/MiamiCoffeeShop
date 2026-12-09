import { defineConfig, devices } from "@playwright/test";

// UI tests run against the built site (vite preview) with /api/* mocked in each test.
export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: "http://localhost:4173" },
  webServer: { command: "npm run build && npx vite preview --port 4173 --strictPort", url: "http://localhost:4173", reuseExistingServer: true, timeout: 120_000 },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
    // Add { name: "mobile-webkit", use: { ...devices["iPhone 15"] } } where WebKit is installed (CI).
  ],
});
