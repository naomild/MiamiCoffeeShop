# Playwright Test: config, web server, CI

Sources (fetched 2026-12-09):
- Test configuration: https://playwright.dev/docs/test-configuration
- Web server: https://playwright.dev/docs/test-webserver
- Trace viewer: https://playwright.dev/docs/trace-viewer
- Continuous Integration: https://playwright.dev/docs/ci
- Mock APIs (`page.route`): https://playwright.dev/docs/mock

## Key facts
- `defineConfig({ testDir, retries, reporter, use: { baseURL, trace }, projects, webServer })`.
- `webServer: { command, url, reuseExistingServer: !process.env.CI }` starts the app before tests (for us: `netlify dev` or `vite preview`).
- `trace: 'on-first-retry'` records traces only when a retried test runs; pass `--trace off` locally to save CPU.
- `page.route(url, route => route.fulfill({ json }))` mocks a backend; use it for `/api/availability` and failures (500, slow).
- `retries: process.env.CI ? 2 : 0`; `forbidOnly: !!process.env.CI` stops a committed `test.only`.
- Web-first assertions (`await expect(locator).toBeVisible()`) auto-wait; avoid `waitForTimeout`.

## What this means for MiamiCoffeeShop
- See `examples/playwright.config.ts` and `examples/01-menu-a11y.spec.ts`.
