# MiamiCoffeeShop: research docs

Context for the team of expert agents that will design, build, test and deploy **Miami Coffee Shop Menu**. It's an installable, offline-capable, bilingual (English/Spanish) digital menu showing prices, calories, caffeine, allergens, dietary tags, customizations and today's availability.

**Architecture decision:** a PWA on Netlify, with a static front end, Netlify Functions for the Claude, GitHub and USDA calls, Netlify Blobs for live state, and **no other servers**. `data/menu.json` in the repo is the single source of truth.

## Index

| # | Document | What it covers |
|---|---|---|
| — | [decisions.md](decisions.md) | **Decisions log** (D1–D8) from the project lead, plus open questions. If a doc disagrees with this log, the log wins. |
| 1 | [01-use-case-and-menu-data-model.md](01-use-case-and-menu-data-model.md) | User stories, menu fields, JSON data model, client-side search and filters, USDA FoodData Central nutrition estimates, FDA calorie and allergen rules (chain vs. single shop, 2,000-calorie statement, 9 major allergens, cross-contact), USD prices and the Miami-Dade sales-tax decision |
| — | [examples/menu.schema.json](examples/menu.schema.json) | JSON Schema (draft 2020-12) for `data/menu.json` |
| — | [examples/menu.sample.json](examples/menu.sample.json) | Sample menu that validates against the schema (placeholder nutrition values) |
| 2 | [02-pwa-installability-and-offline.md](02-pwa-installability-and-offline.md) | Install requirements on iPhone and Android, manifest, service-worker caching strategies, cache updates when the menu changes, when Capacitor would be needed |
| 3 | [03-architecture.md](03-architecture.md) | Static site + Functions + Blobs architecture, Netlify limits, the menu-change → build → redeploy pipeline, images, the "sold out today" toggle without a redeploy, env vars, repo layout |
| 4 | [04-agent-console-and-security.md](04-agent-console-and-security.md) | Agent Console: listing `.claude/agents`, streaming chat via the Claude Messages API in Functions, propose → diff → schema check → Approve → GitHub commit → redeploy; security (password gate, single-repo fine-grained token, path allow-list, no secrets in the browser, rate limits, prompt injection); long jobs with background functions |
| 5 | [05-testing-and-accessibility.md](05-testing-and-accessibility.md) | Test layers (Ajv, Vitest, MSW, Playwright, axe, Lighthouse), Agent Console security tests, WCAG 2.2 AA: card semantics, contrast with glass surfaces, alt text, text sizes, allergens not conveyed by color alone, `lang` attributes |
| — | [../README.md](../README.md) | **Agent Console v1** (decision D9): what's built, how to run it locally and how to deploy it on Netlify. |
| — | [../knowledge/](../knowledge/README.md) | Each agent's own knowledge folder (decision D8): `docs/` notes from official documentation with source links, and tested `examples/`. Agents read it first; these docs still win. |
| — | [agent-brains.md](agent-brains.md) | Each agent's first name, model (opus / sonnet / haiku), why that model, personality and knowledge folder (decision D10). |
| — | [expert-roster.md](expert-roster.md) | The 12 expert agents (10 required + 2 added), one-line job descriptions, the shared-skills catalogue and matrix, phase ownership and per-agent Console permissions. Built as `.claude/agents/` + `.claude/skills/` (see the root `CLAUDE.md`). |

## Key decisions at a glance

The full list is in [decisions.md](decisions.md).

- **Netlify Free plan:** our own password gate, and only 2 Netlify rate-limit rules (login and chat); everything else uses Blobs counters.
- **Approve commits straight to `main`:** no pull-request step. A fine-grained, single-repo, expiring personal access token; no GitHub App for now.
- **USDA lookups are staff-only:** results are saved in `menu.json`. Customers with allergy questions get a link to the FDA's Food Allergies page, not advice.
- **Money is stored in integer cents.** Prices are shown **before** the 7% Florida + Miami-Dade sales tax, with a note saying so.
- **Nutrition values from USDA FDC are marked `estimated`** until staff confirm them.
- **Federal menu labeling doesn't apply** to a single shop (it covers chains with 20+ locations), but we follow its format voluntarily, including the 2,000-calorie statement.
- **Allergens are written in words, with "Contains" and "May contain" lines,** in both languages, plus a cross-contact disclaimer.
- **"Sold out today"** is stored in Netlify Blobs under a date key, so it needs no redeploy and resets daily.
- **Agents can only *propose*.** The server validates paths and the schema, a human approves the stored diff, and the build re-validates before anything goes live.
- **Long agent work runs in background functions** (15 min), with progress in Blobs. Chat streams within the 60 s synchronous limit.

## Notes on sources

Each document ends with its sources. Some official pages (docs.netlify.com, docs.github.com, fda.gov) were checked through search excerpts rather than full-page reads, because the research environment couldn't load them directly. **Re-verify exact limits** (Netlify streaming limits especially) **and Claude model IDs** against the live docs when implementing.
