// Example spec: axe scans in several states, language switching, offline banner, target size.
// Run (with @playwright/test and @axe-core/playwright installed):
//   npx playwright test -c knowledge/qa-engineer/examples --project=mobile-chromium --trace off
import { test as base, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const html = readFileSync(fileURLToPath(new URL("./fixtures/menu.html", import.meta.url)), "utf8");

// One fixture so every scan uses the same WCAG tags (Playwright's recommended pattern).
const test = base.extend<{ makeAxeBuilder: () => AxeBuilder }>({
  makeAxeBuilder: async ({ page }, use) => {
    await use(() => new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]));
  },
});

test.beforeEach(async ({ page }) => {
  // Serve the fixture as if it were the site. In the app, use baseURL + webServer instead.
  await page.route("https://menu.test/**", (route) => route.fulfill({ contentType: "text/html", body: html }));
  await page.goto("https://menu.test/");
});

test("menu has no automatically detectable WCAG A/AA violations", async ({ makeAxeBuilder }) => {
  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

test("dark mode has no violations either", async ({ page, makeAxeBuilder }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  expect((await makeAxeBuilder().analyze()).violations).toEqual([]);
});

test("switching to Spanish updates html[lang] and the copy", async ({ page, makeAxeBuilder }) => {
  const toggle = page.getByRole("button", { name: "Español" });
  await expect(toggle).toHaveAttribute("lang", "es"); // the language name is marked in its own language
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Menú");
  await expect(page.getByText("Contiene: leche")).toBeVisible();
  await expect(page.getByText(/7% de impuesto/)).toBeVisible(); // taxDisplay.note.es in menu.json
  expect((await makeAxeBuilder().analyze()).violations).toEqual([]);
});

test("going offline shows a status message", async ({ page, context }) => {
  await context.setOffline(true);
  await expect(page.getByRole("status")).toHaveText(/offline/i);
  await context.setOffline(false);
  await expect(page.getByRole("status")).toBeHidden();
});

test("buttons meet the 44×44 target we design to (WCAG 2.5.8 minimum is 24×24)", async ({ page }) => {
  for (const b of await page.getByRole("button").all()) {
    const box = await b.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
});

test("allergen info links to the FDA, never to our own advice", async ({ page }) => {
  await expect(page.getByRole("link", { name: /FDA/ })).toHaveAttribute("href", /^https:\/\/www\.fda\.gov\//);
});
