---
name: automated-testing
description: "Write and run MiamiCoffeeShop automated tests: Ajv schema checks, Vitest unit and business-rule tests, Function tests with MSW mocks, Playwright end-to-end (WebKit, mobile, offline), CI and build gates."
user-invocable: false
---

# Automated testing

Source: `docs/05-testing-and-accessibility.md` §5.1–5.2.

## Layers
| Layer | Tool | Must cover |
|---|---|---|
| Schema | Ajv 2020 (`strict`, `allErrors`, formats) | `data/menu.json` validates (this is also a build gate) |
| Business rules | Vitest | Unique IDs, references, price and calorie ranges, seasons, `menuVersion`, allergen ⇔ tag consistency |
| Unit | Vitest | Money formatting, build totals (price, calories, caffeine), effective allergens, the NL filter parser (en/es), availability merge, NY-timezone date |
| Functions | Vitest + MSW + a Blobs stub | Auth (good, bad, lockout, expired, tampered HMAC), `canWrite`, Approve uses stored content, stale base, schema failure blocks the commit, Blobs rate-limit 429s |
| End-to-end | Playwright (Chromium, WebKit, `iPhone 15`, `Pixel 7`) | Browse, search "dairy-free drinks under 200 calories", customize, language switch (`lang` attribute), offline after first visit (`context.setOffline(true)`), staff sold-out toggle, Console happy path (mocked) |

## Rules
- **Never call the real Claude, GitHub or FDC APIs in tests.** Use MSW fixtures (a streamed reply, a tool_use → proposal turn, a refusal).
- Run Playwright with `--trace off` by default.
- Report real command output; never claim a test passed without running it.
- Approve commits straight to `main` (D3), so the **Netlify build command** must run `validate:menu` and `npm test`.

Worked examples: `docs/05` §5.1 (`buildTotals` → `{ priceCents: 670, calories: 245, caffeineMg: 192, allergens: [] }` for a large café con leche with oat milk and an extra shot).

---
_Roster skill S28. Owner: `qa-engineer`. Shared by: `mobile-pwa-engineer`, `agent-console-engineer`, `netlify-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
