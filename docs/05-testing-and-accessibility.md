# 5. Testing and accessibility

**Goals:**

- Bad menu data can never go live.
- Prices, calories and allergens always display correctly.
- Search and filters work, including offline.
- The menu is usable with a screen reader, at large text sizes, and in English or Spanish. The target is **WCAG 2.2 Level AA**.

---

## 5.1 Test layers

| Layer | Tool | Runs | What |
|---|---|---|---|
| Schema validation | **Ajv** (draft 2020-12, `strict: true`, `allErrors: true`, `ajv-formats`) | Pre-commit, CI, **Netlify build**, and inside the Approve function | `data/menu.json` against `schemas/menu.schema.json` |
| Business rules | Vitest | CI + build | Unique IDs; references resolve; price and calorie ranges; seasonal `startDate ≤ endDate`; `menuVersion` increases; every item with `milk` in `allergens` isn't tagged `dairy-free` or `vegan`; `tree-nuts`/`peanuts` ⇒ not `nut-free`; `wheat` ⇒ not `gluten-free`; `egg`/`fish`/`crustacean-shellfish` ⇒ not `vegan` |
| Unit | **Vitest** | CI + build | Money formatting; build price and calorie math; effective-allergen computation; the natural-language filter parser; availability merge (JSON + Blobs + season + day); date in `America/New_York` |
| Function tests | Vitest + mocked `fetch` (MSW) and a Blobs stub | CI | Auth (good/bad password, lockout, expired cookie, bad HMAC); `canWrite` path allow-list; proposal → approve uses **stored** content; stale-base rejection; schema failure blocks a commit; rate-limit responses |
| End-to-end | **Playwright** (Chromium, WebKit, mobile emulation such as `devices['iPhone 15']` and `devices['Pixel 7']`) | CI against `netlify dev` or the **deploy preview URL** | Customer flows, offline, language switch, staff sold-out toggle, Agent Console happy path with Claude/GitHub mocked |
| Accessibility | **axe-core** via `@axe-core/playwright`, plus manual screen-reader checks | CI (automatic) + before each release (manual) | See 5.3 |
| Performance | Lighthouse CI (performance, accessibility, best practices) | On deploy previews | Budgets: LCP < 2.5 s on "Slow 4G", total JS < 100 KB gzip. (Lighthouse removed its separate PWA category in v12, so test installability with Playwright and manual checks instead.) |

### Example tests

```ts
// tests/unit/menu-schema.test.ts
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import schema from "../../schemas/menu.schema.json";
import menu from "../../data/menu.json";

test("menu.json matches schema", () => {
  const ajv = new Ajv2020({ strict: true, allErrors: true }); addFormats(ajv);
  const validate = ajv.compile(schema);
  expect(validate(menu), JSON.stringify(validate.errors, null, 2)).toBe(true);
});

test("price and calories for a customized build", () => {
  // Large café con leche ($4.95, 250 Cal) + oat milk (+$0.75, -10) + extra shot (+$1.00, +5)
  expect(buildTotals(menu, "cafe-con-leche", "large", ["oat-milk", "extra-shot"]))
    .toEqual({ priceCents: 670, calories: 245, caffeineMg: 192, allergens: [] });
});

test("almond milk swaps milk for tree nuts", () => {
  expect(buildTotals(menu, "cafe-con-leche", "small", ["almond-milk"]).allergens).toEqual(["tree-nuts"]);
});
```

```ts
// tests/e2e/menu.spec.ts (Playwright)
test("dairy-free drinks under 200 calories", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: /search the menu/i }).fill("dairy-free drinks under 200 calories");
  const cards = page.getByRole("article");
  await expect(cards).not.toHaveCount(0);
  for (const card of await cards.all()) {
    await expect(card.getByText(/contains:.*milk/i)).toHaveCount(0);
  }
});

test("works offline after first visit", async ({ page, context }) => {
  await page.goto("/");
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: /cafecito/i })).toBeVisible();
  await expect(page.getByText(/offline/i)).toBeVisible();
});

test("Spanish switch sets lang and translates", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /español/i }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByText("Contiene:").first()).toBeVisible();
});
```

Display checks:

- Every card shows a price formatted as `$X.XX`, with no `NaN` and no float artifacts such as `$5.750000001`.
- Calories appear as `N Cal` or a range `A–B Cal`; estimated values show `≈`.
- The 2,000-calorie statement and the allergen disclaimer are visible in both languages.
- Sold-out items show the text "Sold out today" (not just greyed out) and are excluded by "available now".
- A **snapshot test** of a rendered card in both languages catches accidental changes.

### CI

Use a GitHub Actions workflow on push and PR: `npm ci` → `validate:menu` → `vitest run` → `playwright test --trace off` against `netlify dev` (or wait for the Netlify deploy preview and test that URL). The **Netlify build command runs the schema and unit tests too**, so a direct commit from the Agent Console is still checked even without CI ([03](03-architecture.md) §3.3).

---

## 5.2 Testing the Agent Console safely

- **Never call the real Claude API or GitHub in automated tests.** Mock `api.anthropic.com` and `api.github.com` with MSW and recorded fixtures (a streamed chat reply; a `tool_use` → `propose_change` turn; a refusal).
- **Security tests (must pass):**
  - Proposals with paths `../netlify.toml`, `netlify/functions/x.ts`, `.claude/agents/a.md`, `.github/workflows/x.yml`, `data/../netlify.toml` and `DATA/menu.json` are all rejected.
  - An approve request whose body contains different content still commits the stored content.
  - Approve without a cookie → 401; with a tampered HMAC → 401; with a cross-origin `Origin` → 403.
  - A `menu.json` with a price of `-1`, a missing `es` translation, or an unknown allergen → schema failure, and no commit.
  - Login brute force → 429 or lockout.
  - The browser bundle contains no `sk-ant-`, `github_pat_` or FDC key strings (grep `dist/` in CI).
- **One manual smoke test per release:** on the live site (Approve commits straight to `main`, per [decisions D3](decisions.md)), chat with one agent, propose a harmless menu typo fix, approve it, see the commit and the redeploy, then revert it the same way.

---

## 5.3 Accessibility (WCAG 2.2 AA)

References: [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/), [MDN Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility).

### Screen-reader-friendly item cards

```html
<article class="item-card" aria-labelledby="item-cafe-con-leche-name">
  <img src="…" alt="A tall glass mug of café con leche with a layer of foam." width="600" height="450">
  <h3 id="item-cafe-con-leche-name">Café con Leche</h3>
  <p class="desc">Espresso with steamed milk, lightly sweetened.</p>
  <dl class="sizes">
    <dt>Small (12 oz)</dt><dd>$4.25 · 190 Cal · ≈64 mg caffeine</dd>
    <dt>Large (16 oz)</dt><dd>$4.95 · 250 Cal · ≈128 mg caffeine</dd>
  </dl>
  <p class="allergens"><strong>Contains:</strong> milk</p>
  <p class="may-contain"><strong>May contain (shared equipment):</strong> tree nuts</p>
  <ul class="tags" aria-label="Dietary"><li>Vegetarian</li><li>Gluten-free</li></ul>
  <p class="status" hidden>Sold out today</p>
  <button type="button" aria-expanded="false" aria-controls="customize-cafe-con-leche">Customize</button>
</article>
```

- **Semantics:**
  - Use one `<article>` per item, an `<h2>` per category and an `<h3>` per item, so screen-reader users can jump by heading.
  - Show prices and nutrition as **text**, with a `<dl>` for sizes.
  - Don't make the whole card a giant link or button. Use a real `<button>` for "Customize".
- **Live updates:**
  - When the customizer changes price or calories, announce the new total through **one** `aria-live="polite"` region ("Large, oat milk, extra shot: $6.70, 245 calories").
  - Filter results announce "12 items shown".
  - Don't announce every keystroke in search; debounce it.
- **Filters:** use native `<input type="checkbox">` and `<fieldset>`/`<legend>` ("Dietary", "Exclude allergens"), and a `<input type="range">` or `<select>` for max calories, all with visible labels.
- **Keyboard and focus:**
  - Everything is reachable with Tab, with a **visible focus indicator** (WCAG 2.4.7, 2.4.11).
  - The customizer sheet or dialog traps focus and returns it to the trigger on close (use `<dialog>`).
  - Add a "Skip to menu" link.
- **Target size:** at least **24×24 CSS px** (WCAG 2.5.8 AA). Aim for 44×44 pt per Apple's HIG for the main controls, chips and toggles. The staff sold-out toggles should be bigger still.

### Color contrast

- Text needs **4.5:1**, large text (≥ 24 px, or ≥ 18.66 px bold) **3:1**, and UI components and focus rings **3:1** (WCAG 1.4.3, 1.4.11).
- Translucent "liquid glass" surfaces over photos are the main risk. Put text on a **solid or heavily frosted backing** with a fallback colour, test contrast against the *worst-case* photo region, and respect **`prefers-reduced-transparency`** and **`prefers-contrast: more`** by switching to opaque surfaces.
- Support **dark mode** (`prefers-color-scheme`) with its own contrast-checked palette.
- Automate it: axe's `color-contrast` rule in Playwright, plus manual spot checks over images. axe can't fully judge text over photos.

### Alt text for food photos

- Describe **what a customer would want to know**: the drink type, the vessel, hot or iced, toppings, and portion cues. *"A tall iced latte with a pale purple tint, ice cubes, in a clear plastic cup with a green straw."* Don't start with "Image of" or include marketing fluff.
- Provide `alt` in **both languages** (`image.alt.en/es` is required by the schema), and switch it with the UI language.
- A purely decorative background image gets `alt=""`.
- Agents that add photos must write alt text. It's part of the schema, and the reviewer checks it on the diff.

### Readable text sizes

- Base font size **≥ 16 px**, sized in `rem`, and follow the user's text-size setting. On iOS, use `font: -apple-system-body` or `rem` scaling so **Dynamic Type** is honored.
- The layout must work at **200 % zoom** and **320 CSS px width** without horizontal scrolling (WCAG 1.4.4, 1.4.10). Don't use `maximum-scale=1` or `user-scalable=no` in the viewport tag.
- Line height ≥ 1.5 for descriptions. Don't put long paragraphs in all caps.
- Respect `prefers-reduced-motion`, so parallax or glass shimmer animations turn off.

### Allergen information must not rely on color or icons alone

- Write allergens in words: "Contains: milk, wheat". Icons are optional and decorative, with `aria-hidden="true"` next to the text, never in place of it (WCAG 1.4.1 *Use of Color*, 1.1.1 *Non-text Content*).
- Sold out: show the text "Sold out today / Agotado hoy" as well as a dimmed style.
- "Estimated" calories: show the `≈` symbol **and** a text tooltip or footnote: "≈ estimated".
- Filter chips show their selected state with a checkmark or text change **and** `aria-pressed`/`checked`, not just a colour change.

### Correct `lang` attributes (English/Spanish)

- Set `<html lang="en">` or `<html lang="es">` to match the selected language, update it when the user switches, and persist the choice (`localStorage` + `?lang=es`). The default comes from `navigator.languages`; Miami traffic has many `es-*` browsers.
- Mark any **mixed-language** text: an English UI showing the Spanish item name *Pastelito de Guayaba* uses `<span lang="es">Pastelito de Guayaba</span>`, so screen readers pronounce it correctly (WCAG 3.1.2 *Language of Parts*).
- The language switcher is labeled in each target language: `<button lang="es">Español</button>` / `<button lang="en">English</button>`.
- Format numbers and currency with `Intl` for the active locale, but keep the `$` currency and `Cal` unit consistent.

### Manual checks before each release

- **VoiceOver on iPhone** (Safari and the installed PWA): swipe through a card and hear name, sizes, prices, calories, "Contains", and "May contain". Rotor → Headings jumps by category.
- **TalkBack on Android** (Chrome and the installed PWA): the same flow.
- iOS **Larger Text** at its maximum; Android font size at its maximum.
- Keyboard-only on a desktop browser.
- **Reduce Transparency** and **Increase Contrast** turned on (iOS Accessibility settings): glass surfaces become opaque and stay legible.

---

## 5.4 Sources

- W3C, WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C, Understanding WCAG 2.2 (1.4.3 Contrast, 1.4.11 Non-text contrast, 2.5.8 Target size, 3.1.2 Language of parts): https://www.w3.org/WAI/WCAG22/Understanding/
- W3C WAI-ARIA Authoring Practices Guide: https://www.w3.org/WAI/ARIA/apg/
- MDN, Accessibility: https://developer.mozilla.org/en-US/docs/Web/Accessibility
- MDN, `lang` global attribute: https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/lang
- MDN, `prefers-reduced-transparency` / `prefers-contrast` / `prefers-reduced-motion`: https://developer.mozilla.org/en-US/docs/Web/CSS/@media
- Apple Human Interface Guidelines, Accessibility: https://developer.apple.com/design/human-interface-guidelines/accessibility
- Deque, axe-core and `@axe-core/playwright`: https://github.com/dequelabs/axe-core
- Playwright docs (emulation, offline, test runner): https://playwright.dev/docs/intro
- Vitest: https://vitest.dev/
- Ajv JSON Schema validator: https://ajv.js.org/
- Mock Service Worker: https://mswjs.io/
- Lighthouse CI: https://github.com/GoogleChrome/lighthouse-ci
