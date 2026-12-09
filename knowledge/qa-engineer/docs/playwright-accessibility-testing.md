# Playwright: accessibility testing with axe

Sources (fetched 2026-12-09):
- Playwright, Accessibility testing: https://playwright.dev/docs/accessibility-testing
- Playwright, ARIA snapshots: https://playwright.dev/docs/aria-snapshots
- Playwright, Locators (`getByRole` etc.): https://playwright.dev/docs/locators
- axe-core rule tags: https://github.com/dequelabs/axe-core/blob/develop/doc/API.md#axe-core-tags

## Key facts
- Install `@axe-core/playwright` and use `new AxeBuilder({ page })`.
- `await new AxeBuilder({ page }).analyze()` returns `{ violations, passes, incomplete, ... }`. Assert `expect(results.violations).toEqual([])`.
- Limit to WCAG rules with `.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])` (add `'wcag22aa'` for 2.2 rules axe knows).
- Scope with `.include('#menu')` / `.exclude('#third-party')`; skip a rule with `.disableRules(['color-contrast'])` **only with a tracked reason**.
- Wait for the UI state you want to test (e.g. open the filter sheet) before `analyze()`; axe checks the DOM as it is at that moment.
- For known issues, Playwright recommends a **violation fingerprint snapshot** rather than disabling rules, so new violations still fail.
- Share setup with a **test fixture** (`test.extend({ makeAxeBuilder })`) so every test uses the same tags.
- Automated tools find only some WCAG problems. Manual checks remain necessary (keyboard, screen reader, zoom, real contrast over photos).
- Locators by role (`getByRole('button', { name: 'Filters' })`) double as accessibility checks: if the role or accessible name is wrong, the test fails.

## What this means for MiamiCoffeeShop
- Every page state gets an axe scan: menu list, item detail, filter sheet open, language = es, dark mode, staff login.
- Contrast over Liquid Glass and photos: axe often reports these as `incomplete` (it can't compute contrast over images). Treat `incomplete` color-contrast as a manual check, not a pass.
- Check `lang` switching with assertions (`html[lang="es"]`), since axe only checks that `lang` is valid.
