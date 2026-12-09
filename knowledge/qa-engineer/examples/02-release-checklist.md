# Example: release go/no-go record

What good looks like: every line has a result that someone actually ran, with the command or the
device, and a link to the evidence. "Should pass" is not a result.

**Release:** menuVersion 2026-12-09.2 · commit `abc1234` · deploy preview https://deploy-preview--example.netlify.app

| # | Check | How | Result |
|---|---|---|---|
| 1 | Menu schema valid | `npm run validate:menu` | ✅ 0 errors |
| 2 | Unit + business rules (prices are integers, allergen math, tax note present) | `npm test` | ✅ 142 passed |
| 3 | E2E mobile-webkit, mobile-chromium, desktop-chromium | `npx playwright test --trace off` (CI run #418) | ✅ 3 × 24 passed |
| 4 | axe WCAG 2.2 A/AA: list, detail, filter sheet, es, dark | in E2E | ✅ 0 violations; 2 `incomplete` contrast over photos → checked by hand ✅ |
| 5 | Offline: open installed app in airplane mode | iPhone 15, iOS 18.1; Pixel 8 | ✅ menu + "Availability as of 9:14 AM" |
| 6 | VoiceOver: find a dairy-free drink under 200 cal | iPhone 15 | ✅ 5 swipes, all labels spoken in Spanish when es |
| 7 | 200% text size | iOS Larger Text max | ⚠️ price wraps under name on 320 px: cosmetic, ticket #57 |
| 8 | Security regressions (CSRF, 401 without session, allow-list) | `npm test -- security` | ✅ 18 passed |
| 9 | High-risk data changes reviewed | steward sign-off on 2 allergen edits | ✅ linked in proposal p_9f2 |

**Decision:** GO. Ticket #57 is cosmetic and not a blocker (no information lost, WCAG 1.4.10 still met).
**Signed:** qa-engineer, 2026-12-09 14:05 ET
