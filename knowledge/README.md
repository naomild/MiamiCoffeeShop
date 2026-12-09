# Agent knowledge

Each agent in `.claude/agents/` has its own folder here (decision D8 in `docs/decisions.md`):

```
knowledge/<agent-name>/
  docs/      reference notes taken from the official documentation, each with its source link and fetch date
  examples/  2–3 small, correct worked examples that show what good looks like
```

Every agent file starts with **"Before you answer"**: read every file in your knowledge folder first and
prefer it over memory. **`docs/` (and `docs/decisions.md` above all) still win** over these notes; when they
disagree, the agent says so in its report.

## What each agent has

| Agent | docs/ (sources) | examples/ |
|---|---|---|
| orchestrator | Claude Code subagents: parallel runs, nesting depth, allowlist, background, resume | parallel plan · complete expert brief · ship decision |
| meta-agent-builder | Claude Code subagent frontmatter; Claude Code skills | annotated agent file · annotated skill file · **team check** (agents + skills + knowledge) ▶ |
| software-architect | Ajv strict mode + JSON Schema 2020-12; Netlify platform limits | **validate the sample menu, strict-mode traps** ▶ · decision note · **API boundary rules** ▶ |
| mobile-pwa-engineer | MDN installability/manifest; web.dev + MDN install prompts (iOS/Android); web.dev caching strategies | **manifest + check** ▶ · **service worker, proven offline in Chromium** ▶ · **install-entry logic** ▶ |
| security-engineer | OWASP session management, CSRF, password storage, LLM prompt injection; GitHub fine-grained PATs | **signed `__Host-` session cookie + same-origin check** ▶ · **scrypt hashing** ▶ · **path allow-list** ▶ |
| agent-console-engineer | Claude Messages API, models, streaming, tool use; GitHub Contents API, Git Data API | **SSE accumulator** ▶ · **Contents API commit with stale check** ▶ · **atomic multi-file commit** ▶ |
| ui-designer-apple-liquid-glass (Sable) | Apple HIG Materials / Liquid Glass; HIG Accessibility (visual) | glass tokens CSS · **contrast check over worst-case backdrops** ▶ · tab-bar spec |
| ux-designer-apple-hig (Wren) | Apple HIG tab bars, sheets, search; HIG accessibility (interaction) + WCAG 2.2 | allergy-filter flow · install flow · microcopy structure |
| qa-engineer | Playwright emulation; accessibility testing with axe; test runner config | **axe + language + offline + target-size spec** ▶ · Playwright config · release go/no-go record |
| netlify-engineer | Functions, Blobs, environment variables, headers, rate limiting | `netlify.toml` + **check** ▶ · **Blobs rate counter (CAS)** ▶ · **idempotent background job** ▶ |
| menu-data-nutrition-steward | FDA menu labeling; FDA 9 major allergens; USDA FoodData Central API | **new item validated (schema + business rules)** ▶ · **FDC estimate from real SR Legacy values** ▶ · high-risk change review |
| bilingual-content-editor | W3C language declarations; MDN `Intl.NumberFormat` (with observed output) | bilingual item copy · **en/es formatter** ▶ · `lang` markup |

▶ = runnable and run (20 checks; all passed on 2026-12-09 with Node 22.23, Chromium from Playwright 1.63).

About the original request: there is no "API integration expert" or open-meteo.com in this project (that was
the Beach Day app). The only outside data API here is **USDA FoodData Central**, owned by the
menu-data-nutrition-steward, so it got the USDA/FDA notes instead.

## Run the examples

```bash
cd knowledge
npm install
npm run examples
```

- Node 22.6+ (runs `.ts` with built-in type stripping). Dependencies are only for the examples, not the app.
- The service-worker test and the Playwright spec need Chromium. Claude Code cloud sessions have it preinstalled; elsewhere run `npx playwright install chromium`. In this environment only Chromium is available, so the spec runs the `mobile-chromium` and `desktop-chromium` projects; `mobile-webkit` is for CI.
- Some examples read `../docs/examples/menu.schema.json` and `menu.sample.json`, so run them inside the repo.

## What running them found (and fixed)

- Service worker: the first draft lost the old `menuVersion` because the cached body was consumed by the page, and it didn't serve precached JS offline. Both fixed in `mobile-pwa-engineer/examples/02-sw.js`.
- Glass contrast: muted text on a 72% glass fill failed over a black backdrop (4.21:1), and the HIG's 35% dimming gives white text only ~2.4:1 over a white photo. Tokens changed (80% fill, 55% text scrim).
- Data: the sample menu tags `iced-oat-lavender-latte` `nut-free` while `mayContain` lists `tree-nuts` (open question in `docs/decisions.md`).
- `Intl`: `es-ES` formats USD as `5,75 US$` (with a no-break space), so we pin `es-US` + `narrowSymbol`; `milligram` and `kilocalorie` aren't valid `Intl` units.

## Keeping it current

The meta-agent-builder owns these folders. When a note is stale, refresh it from the linked source, update the
fetch date, re-run `npm run examples`, and run `node meta-agent-builder/examples/03-check-team.mjs`.
Never put secrets, tokens or customer data in this folder.

**Open question:** the deployed Agent Console doesn't load `knowledge/` yet (only the agent body and skills),
see `docs/decisions.md`.
