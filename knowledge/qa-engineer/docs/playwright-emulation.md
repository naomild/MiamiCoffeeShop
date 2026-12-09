# Playwright: devices and emulation

Sources (fetched 2026-12-09; Playwright 1.63):
- Emulation: https://playwright.dev/docs/emulation
- Test configuration / `use` options: https://playwright.dev/docs/test-use-options
- Projects: https://playwright.dev/docs/test-projects
- Browsers (WebKit, Chromium, Firefox): https://playwright.dev/docs/browsers
- Network (route, offline): https://playwright.dev/docs/network

## Key facts
- Device presets: `devices['iPhone 13']`, `devices['Pixel 7']` etc. set `userAgent`, `viewport`, `deviceScaleFactor`, `isMobile`, `hasTouch` and the default browser (`webkit` for iPhones).
- Emulation options (in `use:` or `browser.newContext()`):
  - `viewport`, `deviceScaleFactor`, `isMobile`, `hasTouch`
  - `locale` (e.g. `'es-US'`), `timezoneId` (e.g. `'America/New_York'`)
  - `colorScheme: 'light' | 'dark' | 'no-preference'`
  - `reducedMotion: 'reduce' | 'no-preference'`
  - `forcedColors: 'active' | 'none'`, `contrast: 'more' | 'no-preference'`
  - `offline: true` / `context.setOffline(true)` emulates network loss; it affects navigations, `fetch` and XHR, and fires the page's `offline` event.
  - `geolocation` + `permissions`, `javaScriptEnabled`.
- `page.emulateMedia({ colorScheme, reducedMotion, forcedColors, contrast, media })` changes media features mid-test.
- Projects run the same tests across browsers/devices: one project per entry in `projects: [...]`.
- **WebKit in Playwright is not Safari on iOS.** It is a good proxy for layout and JS, but install (Add to Home Screen), storage eviction and VoiceOver need a real iPhone.

## What this means for MiamiCoffeeShop
- Required projects: `mobile-webkit` (`devices['iPhone 13']`), `mobile-chromium` (`devices['Pixel 7']`), `desktop-chromium`.
- Run the key journeys in `locale: 'es-US'` too, plus `colorScheme: 'dark'`, `reducedMotion: 'reduce'` and `offline`.
- Use `timezoneId: 'America/New_York'` so date-keyed sold-out lists match Miami time.
- In this cloud container only Chromium is installed: run `--project=mobile-chromium` here and the full matrix in CI.
