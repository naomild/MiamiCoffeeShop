# Expert roster: the agent team for MiamiCoffeeShop

**Project decision (fixed):** MiamiCoffeeShop is a **PWA on Netlify**: a static front end, **Netlify Functions** for the Claude and GitHub calls, and **no other servers**. State that changes without a redeploy lives in Netlify Blobs. See [03-architecture.md](03-architecture.md).

**Built:** the agents are in `.claude/agents/` and the skills in `.claude/skills/` (S1–S34 are named in each skill's footer). How they work together is in the root `CLAUDE.md`.

This roster lists the expert agents needed to **design, build, test and deploy** the app and to **run its Agent Console**. Each agent becomes a file in `.claude/agents/<id>.md`, which the Agent Console lists ([04](04-agent-console-and-security.md) §4.1).

- **10 roles are required** by the project lead.
- **3 roles are added** because this app specifically needs them: correct allergen and nutrition data is a customer-safety issue, the whole product is bilingual, and staff sign-in and roles (Supabase Auth) decide who may approve commits to `main`.
- Other roles were considered and left out (see the end).

Models follow the console's mapping: `opus` → `claude-opus-5-5`, `sonnet` → `claude-sonnet-5-5`, `haiku` → `claude-haiku-5-5`. Names, models and the reason for each model: [agent-brains.md](agent-brains.md) ([decisions D10](decisions.md)).

---

## 1. The roster

| # | Agent id (`.claude/agents/<id>.md`) | Persona | Model | One-line job description |
|---|---|---|---|---|
| 1 | `orchestrator` | **Marisol** | opus | Runs the team: breaks the lead's goals into tasks, assigns them to the right experts, tracks progress, resolves conflicts, and decides when work is ready to ship. |
| 2 | `meta-agent-builder` | **Tobias** | sonnet | Builds and improves the agents themselves: writes and refines each `.claude/agents/*.md` (frontmatter, persona, prompt, tools), runs evals on them, and fixes weak spots. |
| 3 | `software-architect` | **Ignacio** | opus | Owns the overall design (static site + Functions + Blobs), the repo layout, the `menu.json` schema contract and API boundaries, and reviews every significant change against it. |
| 4 | `mobile-pwa-engineer` | **Priya** | sonnet | Builds the customer front end as an installable, offline-first PWA (manifest, service worker, caching, iOS/Android install UX, image loading, search and filters). |
| 5 | `security-engineer` | **Ruth** | opus | Threat-models and hardens everything: the staff password gate, sessions, CSRF, the single-repo fine-grained token, the path allow-list, rate limits, CSP, and prompt-injection defenses. |
| 6 | `agent-console-engineer` | **Dario** | opus | Builds the Agent Console: the agent list, streaming chat through the Claude Messages API in Functions, agent tools, proposals with diffs and schema checks, and the Approve → GitHub commit flow. |
| 7 | `ui-designer-apple-liquid-glass` | **Sable** | sonnet | Designs the visual layer in an Apple "Liquid Glass" style (translucent layered surfaces, depth, light, type, color, motion) and makes it legible and accessible over food photos. |
| 8 | `ux-designer-apple-hig` | **Wren** | sonnet | Designs the user experience following Apple's Human Interface Guidelines: information architecture, flows (browse, filter, customize, install, staff sold-out toggle, approve), microcopy and accessibility behavior. |
| 9 | `qa-engineer` | **Odette** | sonnet | Owns quality: the test strategy and suites (schema, unit, functions, Playwright end-to-end, offline, axe accessibility, security regressions) and the release go/no-go checklist. |
| 10 | `netlify-engineer` | **Kofi** | sonnet | Owns the platform: `netlify.toml`, the build pipeline and its validation gates, Functions config and limits, background jobs, Blobs stores, env vars, headers, Image CDN, deploy previews and rollback. |
| 11 | `menu-data-nutrition-steward` *(added)* | **Nadia** | sonnet | Owns the accuracy of `data/menu.json`: prices, sizes, modifiers, USDA FoodData Central nutrition estimates, allergens and cross-contact, FDA labeling and claim rules, and the sales-tax note. |
| 12 | `bilingual-content-editor` *(added)* | **Lucía** | haiku | Writes and reviews all customer-facing copy in English and Spanish (Miami/U.S. Spanish): item names and descriptions, allergen and calorie statements, alt text and UI microcopy. |
| 13 | `supabase-auth-engineer` *(added)* | **Inés** | opus | Owns staff sign-in with Supabase Auth: the browser client (publishable key only), sign-up, log-in, log-out, forgot password and Google, redirect URLs, server-side access-token verification (JWKS, issuer, audience, expiry), the `profiles` table with row level security, and owner-only `super_admin` assignment. |

### Why the two additions

- **`menu-data-nutrition-steward`.** Allergen, calorie and caffeine data is what customers rely on for their health, and it changes every week through the Agent Console. None of the required roles is a domain expert in FDA menu-labeling rules, the 9 major allergens, cross-contact, or turning USDA FDC data into per-recipe estimates. This agent also does the content review behind every **Approve** on a menu change.
- **`bilingual-content-editor`.** The schema makes Spanish **mandatory** for every name, description and alt text, and the allergen disclaimer must be just as clear in Spanish. Machine-quality Spanish in a Miami coffee shop is a visible quality and safety problem, so a dedicated editor is justified.

### Considered and not added (covered by existing roles)

| Candidate | Covered by |
|---|---|
| Separate front-end engineer | `mobile-pwa-engineer` (the whole customer front end), plus `agent-console-engineer` for `/staff` |
| Backend engineer | There's no backend beyond Functions: `agent-console-engineer` + `netlify-engineer` |
| Accessibility specialist | Shared by `ux-designer-apple-hig` (Wren), `ui-designer-apple-liquid-glass` (Sable) and `qa-engineer` (see the skill matrix) |
| DevOps / SRE | `netlify-engineer` (Netlify is the only platform) |
| Database engineer | No database: `menu.json` in Git, plus Netlify Blobs |
| Product manager | The project lead plus `orchestrator` |
| Native iOS/Android (Capacitor) engineer | Not needed: the decision is PWA-only ([02](02-pwa-installability-and-offline.md) §2.3). Revisit if ordering, payments or push are added. |
| Legal / tax advisor | Not an agent's job. `menu-data-nutrition-steward` flags FDA and sales-tax questions for a human (the owner or the shop's accountant). |

---

## 2. Skills and which agents share them

Legend: **●** = owner (primary skill), **○** = shares the skill (uses it regularly, reviews others' work in it).

### 2.1 Skill catalogue

| # | Skill | What it covers | Owner ● | Shared by ○ |
|---|---|---|---|---|
| S1 | **Team orchestration and planning** | Breaking goals into tasks, sequencing, handoffs, tracking, conflict resolution, release decisions | orchestrator | software-architect, meta-agent-builder |
| S2 | **Agent design and prompt engineering** | `.claude/agents` frontmatter (`name`, `description`, `model`, `tools`, `personality`), personas, system prompts, tool scoping, least privilege | meta-agent-builder | orchestrator, agent-console-engineer, security-engineer |
| S3 | **Agent evaluation** | Test prompts per agent, rubrics, regression checks when a prompt or model changes | meta-agent-builder | qa-engineer, orchestrator |
| S4 | **Software architecture** | Static + Functions + Blobs design, API boundaries, repo layout, decision records, trade-offs | software-architect | netlify-engineer, agent-console-engineer, mobile-pwa-engineer, security-engineer |
| S5 | **Menu data model and JSON Schema** | `menu.json` structure, schema 2020-12, Ajv, cents-based money, modifiers, allergens math, `menuVersion` | software-architect | menu-data-nutrition-steward, agent-console-engineer, qa-engineer, bilingual-content-editor, mobile-pwa-engineer |
| S6 | **Nutrition data (USDA FoodData Central)** | FDC search/food endpoints, nutrient numbers, recipe scaling, rounding, `estimated` → `confirmed`, rate limits | menu-data-nutrition-steward | agent-console-engineer, netlify-engineer |
| S7 | **Food labeling and allergen compliance** | FDA menu-labeling rule (20+ locations, 2,000-cal statement), the 9 major allergens, cross-contact, nutrient-claim limits, the gluten-free term | menu-data-nutrition-steward | ux-designer-apple-hig, bilingual-content-editor, qa-engineer |
| S8 | **PWA engineering** | Manifest, service worker, Workbox, cache strategies, update flow, offline UX, installability | mobile-pwa-engineer | netlify-engineer, qa-engineer, software-architect |
| S9 | **iOS and Android web platform behavior** | Safari/WebKit limits, Add to Home Screen, `beforeinstallprompt`, storage eviction, standalone mode, Dynamic Type | mobile-pwa-engineer | ux-designer-apple-hig, qa-engineer, ui-designer-apple-liquid-glass |
| S10 | **Front-end engineering (TypeScript, HTML, CSS)** | Vite, components, client-side search and filters, `Intl` formatting, semantic HTML, responsive CSS | mobile-pwa-engineer | agent-console-engineer, ui-designer-apple-liquid-glass, qa-engineer |
| S11 | **Apple Human Interface Guidelines** | Navigation patterns, touch targets (44 pt), typography scale, sheets, controls, platform conventions | ux-designer-apple-hig | ui-designer-apple-liquid-glass, mobile-pwa-engineer |
| S12 | **Liquid Glass visual design** | Translucency, blur and vibrancy, depth, light, color tokens, motion, legibility over photos, opaque fallbacks | ui-designer-apple-liquid-glass | ux-designer-apple-hig, mobile-pwa-engineer |
| S13 | **Design systems and tokens** | Colors, type, spacing and radius tokens as CSS variables, dark mode, component specs | ui-designer-apple-liquid-glass | ux-designer-apple-hig, mobile-pwa-engineer, agent-console-engineer |
| S14 | **UX research, IA and flows** | Customer and staff journeys, information architecture, wireframes, usability heuristics, microcopy structure | ux-designer-apple-hig | ui-designer-apple-liquid-glass, orchestrator, bilingual-content-editor |
| S15 | **Accessibility (WCAG 2.2 AA)** | Semantics, screen readers (VoiceOver/TalkBack), contrast, target size, focus, reduced motion/transparency, info not conveyed by color alone | ux-designer-apple-hig | ui-designer-apple-liquid-glass, qa-engineer, mobile-pwa-engineer, bilingual-content-editor |
| S16 | **Internationalization (en/es)** | `{ en, es }` content model, `lang` and language-of-parts, locale formatting, language switcher, text expansion | bilingual-content-editor | mobile-pwa-engineer, ux-designer-apple-hig, menu-data-nutrition-steward |
| S17 | **Spanish and English copywriting** | Menu descriptions, allergen and calorie statements, alt text, UI strings, consistent terminology | bilingual-content-editor | menu-data-nutrition-steward, ux-designer-apple-hig |
| S18 | **Netlify Functions (v2) and limits** | Request/Response handlers, `config` (path, method, `rateLimit`), 60 s sync / 15 min background, streaming, bundling `included_files` | netlify-engineer | agent-console-engineer, software-architect, security-engineer |
| S19 | **Netlify Blobs** | Stores, keys, `consistency: "strong"`, date-keyed availability, job and proposal records, counters | netlify-engineer | agent-console-engineer, software-architect |
| S20 | **Netlify build, deploy and operations** | `netlify.toml`, build command gates (schema, tests), headers and caching, Image CDN, deploy previews, rollback, env var scopes | netlify-engineer | software-architect, security-engineer, qa-engineer, orchestrator |
| S21 | **Claude API integration** | Messages API, model IDs, streaming, tool use (`strict` tools), prompt caching, effort, refusal handling and fallbacks, usage and cost tracking | agent-console-engineer | meta-agent-builder, software-architect, security-engineer |
| S22 | **Long-running agent jobs** | Background-function tool loops, checkpoints in Blobs, polling UI, task budgets, timeouts and failure recording | agent-console-engineer | netlify-engineer, software-architect |
| S23 | **GitHub REST API and Git** | Contents API (single file + `sha`), Git Data API (tree/commit/ref for atomic multi-file commits) straight to `main` (no PR step, decision D3), conflict detection, commit trailers | agent-console-engineer | security-engineer, netlify-engineer |
| S24 | **Diff and change-review UX** | Unified/side-by-side diffs, highlighting allergen and price changes, approve/reject flow, audit trail | agent-console-engineer | ux-designer-apple-hig, menu-data-nutrition-steward, security-engineer |
| S25 | **Application security** | Password hashing, signed HttpOnly cookies, CSRF/Origin checks, CSP and headers, rate limiting and lockout, secrets handling | security-engineer | agent-console-engineer, netlify-engineer |
| S26 | **LLM and agent security** | Prompt injection, excessive agency, path allow-lists and deny-lists, server-side validation, human-in-the-loop approval, least-privilege tokens | security-engineer | agent-console-engineer, meta-agent-builder, software-architect |
| S27 | **Supply chain and token governance** | Fine-grained PAT (one repo, Contents R/W, expiry, rotation; no GitHub App for now, decision D5), branch protection, dependency review | security-engineer | netlify-engineer, orchestrator |
| S28 | **Automated testing** | Vitest (unit, business rules), MSW mocks for Claude/GitHub/FDC, Playwright end-to-end (WebKit + mobile emulation, offline), snapshots, CI | qa-engineer | mobile-pwa-engineer, agent-console-engineer, netlify-engineer |
| S29 | **Accessibility testing** | axe-core in Playwright, manual VoiceOver/TalkBack scripts, zoom and large-text checks, contrast over photos | qa-engineer | ux-designer-apple-hig, ui-designer-apple-liquid-glass |
| S30 | **Performance and images** | Core Web Vitals budgets, Lighthouse CI, responsive `srcset` via the Image CDN, lazy loading, bundle size | mobile-pwa-engineer | netlify-engineer, ui-designer-apple-liquid-glass, qa-engineer |
| S31 | **Code review and Git workflow** | Small reviewable changes, commit messages, reading diffs, following `docs/` decisions | software-architect | orchestrator, mobile-pwa-engineer, agent-console-engineer, netlify-engineer, security-engineer, qa-engineer, meta-agent-builder |
| S32 | **Project documentation literacy** | Reading and keeping current `docs/` 01–05, this roster, schema docs | orchestrator | **all agents** |
| S33 | **Supabase Auth** | Browser client with the publishable key, sign-up, log-in, log-out, forgot password, Google, redirect URLs, server-side token verification (JWKS, issuer, audience, expiry), role check per request | supabase-auth-engineer | security-engineer, agent-console-engineer |
| S34 | **Row level security** | `profiles` table linked to `auth.users`, owner-only policies, role protection, column privileges, the new-user trigger, owner-only `super_admin` | supabase-auth-engineer | security-engineer, software-architect |

### 2.2 Matrix view (agent × skill)

Columns: **Orc** orchestrator · **Meta** meta-agent-builder · **Arch** software-architect · **PWA** mobile-pwa-engineer · **Sec** security-engineer · **Con** agent-console-engineer · **Sable** ui-designer-apple-liquid-glass · **Wren** ux-designer-apple-hig · **QA** qa-engineer · **Net** netlify-engineer · **Data** menu-data-nutrition-steward · **i18n** bilingual-content-editor · **Auth** supabase-auth-engineer

| Skill | Orc | Meta | Arch | PWA | Sec | Con | Sable | Wren | QA | Net | Data | i18n | Auth |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S1 Orchestration and planning | ● | ○ | ○ | | | | | | | | | |
| S2 Agent design / prompts | ○ | ● | | | ○ | ○ | | | | | | |
| S3 Agent evaluation | ○ | ● | | | | | | | ○ | | | |
| S4 Software architecture | | | ● | ○ | ○ | ○ | | | | ○ | | |
| S5 Menu data model / schema | | | ● | ○ | | ○ | | | ○ | | ○ | ○ |
| S6 USDA FoodData Central | | | | | | ○ | | | | ○ | ● | |
| S7 Labeling and allergen compliance | | | | | | | | ○ | ○ | | ● | ○ |
| S8 PWA engineering | | | ○ | ● | | | | | ○ | ○ | | |
| S9 iOS/Android web behavior | | | | ● | | | ○ | ○ | ○ | | | |
| S10 Front-end engineering | | | | ● | | ○ | ○ | | ○ | | | |
| S11 Apple HIG | | | | ○ | | | ○ | ● | | | | |
| S12 Liquid Glass visual design | | | | ○ | | | ● | ○ | | | | |
| S13 Design systems / tokens | | | | ○ | | ○ | ● | ○ | | | | |
| S14 UX research, IA, flows | ○ | | | | | | ○ | ● | | | | ○ |
| S15 Accessibility (WCAG 2.2) | | | | ○ | | | ○ | ● | ○ | | | ○ |
| S16 Internationalization | | | | ○ | | | | ○ | | | ○ | ● |
| S17 EN/ES copywriting | | | | | | | | ○ | | | ○ | ● |
| S18 Netlify Functions | | | ○ | | ○ | ○ | | | | ● | | |
| S19 Netlify Blobs | | | ○ | | | ○ | | | | ● | | |
| S20 Netlify build/deploy/ops | ○ | | ○ | | ○ | | | | ○ | ● | | |
| S21 Claude API integration | | ○ | ○ | | ○ | ● | | | | | | |
| S22 Long-running agent jobs | | | ○ | | | ● | | | | ○ | | |
| S23 GitHub REST API / Git | | | | | ○ | ● | | | | ○ | | |
| S24 Diff and change-review UX | | | | | ○ | ● | | ○ | | | ○ | |
| S25 Application security | | | | | ● | ○ | | | | ○ | | |
| S26 LLM / agent security | | ○ | ○ | | ● | ○ | | | | | | |
| S27 Token and supply-chain governance | ○ | | | | ● | | | | | ○ | | |
| S28 Automated testing | | | | ○ | | ○ | | | ● | ○ | | |
| S29 Accessibility testing | | | | | | | ○ | ○ | ● | | | |
| S30 Performance and images | | | | ● | | | ○ | | ○ | ○ | | |
| S31 Code review / Git workflow | ○ | ○ | ● | ○ | ○ | ○ | | | ○ | ○ | | |
| S32 Project docs literacy | ● | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ |

---

## 3. Who leads each phase

| Phase | Lead | Core contributors | Reviewers |
|---|---|---|---|
| **Design** | software-architect (system), ux-designer-apple-hig / Wren (experience) | ui-designer-apple-liquid-glass / Sable, menu-data-nutrition-steward, bilingual-content-editor, security-engineer (threat model) | orchestrator |
| **Build: customer PWA** | mobile-pwa-engineer | Sable, Wren, bilingual-content-editor | software-architect, qa-engineer |
| **Build: Functions and platform** | netlify-engineer | agent-console-engineer, security-engineer | software-architect |
| **Build: Agent Console** | agent-console-engineer | security-engineer, netlify-engineer, Wren (console UX) | software-architect, security-engineer |
| **Build: agents themselves** | meta-agent-builder | orchestrator (role boundaries), security-engineer (tool scopes) | qa-engineer (evals) |
| **Test** | qa-engineer | every builder writes tests for their own work; Wren + Sable join accessibility checks | orchestrator (go/no-go) |
| **Deploy** | netlify-engineer | security-engineer (env vars, token, headers), qa-engineer (smoke test on the live deploy) | orchestrator |
| **Run the Agent Console** | orchestrator (routes requests to agents) | menu-data-nutrition-steward + bilingual-content-editor (menu edits), mobile-pwa-engineer / Sable / Wren (UI tweaks), agent-console-engineer (console fixes) | **human staff click Approve**; security-engineer reviews any proposal flagged as risky |

---

## 4. What each agent may propose through the Agent Console

The Console enforces one global path allow-list ([04](04-agent-console-and-security.md) §4.5). The table below is the intended **per-agent narrowing**, set in each agent's prompt and tool configuration by `meta-agent-builder` and checked server-side. Anything outside the allow-list (`netlify/`, `netlify.toml`, `.github/`, `.claude/`, `scripts/`, `schemas/`, `package.json`) can be **discussed in chat** but only changed by a developer in a Claude Code session, outside the Console. There's no pull-request step in the Console: Approve commits straight to `main` ([decisions D3](decisions.md)).

| Agent | May propose changes to |
|---|---|
| menu-data-nutrition-steward | `data/menu.json` |
| bilingual-content-editor | `data/menu.json` (text and alt fields), `src/i18n/**` |
| ui-designer-apple-liquid-glass (Sable) | `src/styles/**`, `public/images/menu/**` |
| ux-designer-apple-hig (Wren) | `src/components/**` (copy and layout only), `src/i18n/**` |
| mobile-pwa-engineer | `src/components/**`, `src/styles/**`, `src/i18n/**` |
| agent-console-engineer, netlify-engineer, security-engineer, software-architect, qa-engineer | Read and advise in the Console. Their own files (`netlify/`, `scripts/`, `schemas/`, config) are on the deny-list, so they change them in Claude Code development sessions, not through the Console. |
| orchestrator, meta-agent-builder | Read and advise only. Agent and skill definitions in `.claude/` change only in Claude Code development sessions, never through the Console. |

---

## 5. Next steps

1. `meta-agent-builder` drafts the 12 files in `.claude/agents/` from this roster, with the frontmatter in [04](04-agent-console-and-security.md) §4.1 and the skills and boundaries above. Sable and Wren get full persona prompts.
2. `orchestrator` reviews the role boundaries, and `security-engineer` reviews the tool scopes.
3. `software-architect` turns [03-architecture.md](03-architecture.md) into the initial repo scaffold, and `netlify-engineer` wires up the build gates.
