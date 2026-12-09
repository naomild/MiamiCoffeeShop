# MiamiCoffeeShop: instructions for Claude Code

## The project
**Miami Coffee Shop Menu** is an installable, offline-capable, bilingual (English/Spanish) digital menu for our Miami coffee shop. Customers see each item's name, description, photo, price per size, calories, caffeine, allergens ("Contains" and "May contain"), dietary tags, milk and add-on options with their price and calorie changes, and whether it's sold out today. They can search, filter (for example, "dairy-free drinks under 200 calories") and switch languages. Staff use a password-protected **Agent Console** (`/staff/agents`) to chat with the team's agents and approve their proposed changes.

## The architecture decision
A **PWA on Netlify**: a static front end, **Netlify Functions** for the Claude, GitHub and USDA calls, **Netlify Blobs** for live state (sold-out list, sessions, rate-limit counters, chats, jobs, proposals), and **no other servers**. `data/menu.json` in Git is the single source of truth for the menu, validated against its JSON Schema in every build.

Decisions in force (full list in `docs/decisions.md`):
- **Netlify Free plan.** We use our own staff password gate. Only 2 Netlify `rateLimit` rules are allowed (login and agent chat), so everything else uses Blobs counters.
- **Approve commits straight to `main`.** There's no pull-request step. The path allow-list and the build gates (schema and tests) still apply.
- **A fine-grained personal access token** for this one repo, with Contents read/write and an expiry. No GitHub App.
- **USDA FoodData Central is staff-only.** Results are saved in `menu.json` as `estimated`. Allergy questions link to the FDA Food Allergies page; the app never gives advice.
- **Prices are shown before tax**, with the 7% note. The app never calculates tax.

## Source of truth
**`docs/` is the source of truth.** Read `docs/decisions.md` first; it wins over every other doc. Then read what the task needs:

| Doc | Covers |
|---|---|
| `docs/README.md` | Index |
| `docs/01-use-case-and-menu-data-model.md` | Menu data, search, USDA estimates, FDA calorie and allergen rules, prices and tax |
| `docs/02-pwa-installability-and-offline.md` | Install on iPhone and Android, offline caching |
| `docs/03-architecture.md` | Static + Functions + Blobs, Netlify limits, build pipeline |
| `docs/04-agent-console-and-security.md` | Agent Console and its security model |
| `docs/05-testing-and-accessibility.md` | Tests and WCAG 2.2 AA |
| `docs/expert-roster.md` | The team, the skill matrix, who leads what |

If the docs don't cover something, say so and raise it as an open question. Don't invent it. When behavior or a decision changes, update the docs in the same piece of work.

## The team
Twelve project subagents live in `.claude/agents/`. Each has a first name, a personality and a model chosen for its job; see `docs/agent-brains.md`. Each one preloads its skills from `.claude/skills/<skill>/SKILL.md` through its `skills:` field, wired exactly as the roster's skill matrix shows (§2.2).

| Agent | Role |
|---|---|
| `orchestrator` (**Marisol**) | Runs the team: plans, runs experts in parallel, routes every handoff, decides when work is ready to ship |
| `meta-agent-builder` (**Tobias**) | Builds and improves the agents and skills themselves; runs agent evals |
| `software-architect` (**Ignacio**) | Architecture, repo layout, `menu.json` schema contract, design reviews |
| `mobile-pwa-engineer` (**Priya**) | Customer front end, PWA, service worker, offline, install UX, performance |
| `security-engineer` (**Ruth**) | Auth, sessions, tokens, allow-list, CSP, rate limits, prompt-injection defenses |
| `agent-console-engineer` (**Dario**) | Agent Console: Claude API chat, proposals and diffs, Approve → GitHub commit, jobs |
| `ui-designer-apple-liquid-glass` (**Sable**) | Visual design, tokens, Liquid Glass surfaces |
| `ux-designer-apple-hig` (**Wren**) | Flows, IA, Apple HIG, accessibility behavior |
| `qa-engineer` (**Odette**) | Tests, accessibility testing, release go/no-go |
| `netlify-engineer` (**Kofi**) | `netlify.toml`, build gates, Functions config, Blobs, env vars, deploys |
| `menu-data-nutrition-steward` (**Nadia**) | `menu.json` accuracy: prices, nutrition, allergens, FDA labeling |
| `bilingual-content-editor` (**Lucía**) | English and Miami/U.S. Spanish copy, alt text, glossary |

### Each agent's knowledge folder
Every agent has `knowledge/<agent-name>/` (decision D8):
- `docs/`: reference notes taken from the official documentation (Claude API, GitHub REST, Netlify, OWASP, MDN, web.dev, Apple HIG, Playwright, FDA, USDA FoodData Central, W3C, Ajv, Claude Code), each with its source link and fetch date.
- `examples/`: two or three small, correct worked examples. The runnable ones were run; see `knowledge/README.md` for how to run them.

Each agent file starts with **"Before you answer"**: read every file in your knowledge folder first and prefer it over memory. `docs/` still wins over the knowledge folder. The meta-agent-builder keeps the folders current, and `node knowledge/meta-agent-builder/examples/03-check-team.mjs` checks agents, skills and knowledge folders together.

## How the team works

### The orchestrator runs experts in parallel
- Start team work with the orchestrator as the **main session**:
  ```bash
  claude --agent orchestrator
  ```
  As the main session, its `tools: Agent(...)` allowlist applies, so it can start only the eleven experts. It launches **independent tasks in parallel** (several expert subagents in the same turn) and runs dependent tasks in sequence.
- You can also delegate to `orchestrator` from an ordinary session ("use the orchestrator to …"). The Claude Code docs say a subagent **can** start its own subagents, up to three layers below the main conversation by default (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`), so this also works. In that mode, the type list inside `Agent(...)` is ignored. Running the orchestrator as the main session is the recommended setup, because the allowlist is enforced and you talk to the orchestrator directly.

### Handoffs go through the orchestrator, never directly
- **Only the orchestrator has the `Agent` tool.** Expert agents can't start other agents.
- When an expert needs another expert's input, or its result should go to someone else, it says so in its final report (which expert, and what they need). The orchestrator reads the report, summarizes what matters, and briefs the next expert.
- Experts start without this conversation's history, so the orchestrator writes complete briefs: goal, docs and files to read, the paths the expert may change, expected output and done criteria.
- Review gates before work is "done":
  - software-architect: design and data contracts
  - security-engineer: anything touching auth, tokens, Functions, agent tools or the allow-list
  - qa-engineer: tests and accessibility
  - menu-data-nutrition-steward and bilingual-content-editor: menu content

### Rules for every agent and session
- Read `docs/decisions.md` first. Stay within your role. Report real command output, and never claim a check passed without running it.
- Never put secrets in the repo, client code, logs or chat. Secrets exist only as Netlify environment variables, read only inside Functions. (On the Free plan Netlify can't scope variables to Functions, so build scripts and client code must never read them; see the open questions in `docs/decisions.md`.)
- Never give allergy or medical advice, never make nutrient or health claims, and never calculate tax.
- Any change to allergens, `mayContain`, dietary tags, prices or calories is high-risk: call it out explicitly.

## Agent Console vs. Claude Code sessions
- **In the deployed Agent Console**, agents can only *propose* changes. Staff review the diff and click **Approve**, which commits straight to `main` and triggers a Netlify redeploy. The server allows only these paths: `data/menu.json`, `public/images/menu/*`, and `src/components|styles|i18n/*`. Each agent is narrowed further (roster §4).
- **Deny-listed paths** (`netlify/`, `netlify.toml`, `.github/`, `.claude/`, `scripts/`, `schemas/`, `package.json`, `.env*`, `src/sw.ts`) change only in Claude Code development sessions like this one.
- `scripts/build-agents.ts` turns `.claude/agents/*.md` frontmatter (`name`, `description`, `model`, `tools`, `skills`, `personality`) into `public/agents.json` for the Console. It fails the build on duplicate names or missing skills. If you add an agent or skill, keep the roster, the `skills:` lists and `.claude/skills/` in sync (the meta-agent-builder's job).

## Useful commands
```bash
npm install
npm run build           # build-agents + build-prompts (agents, skills, knowledge) + vite build → dist/
npm test                # Vitest: request validation, session, markdown, build contract, agents-chat Function (mocked Claude)
npx playwright test --trace off   # UI + axe tests against the built site, /api mocked
npm run typecheck
npx netlify dev         # local site + Functions (needs ANTHROPIC_API_KEY in your shell)
npm run hash-password -- '<passphrase>'   # value for STAFF_PASSWORD_HASH
# once the customer menu lands: npm run validate:menu (Ajv strict: data/menu.json against schemas/menu.schema.json)
```

The Agent Console v1 (decision D9) is built: `/staff/agents/`, served by `netlify/functions/agents-chat.mts`. In it, agents chat and advise only; the propose → Approve → commit flow is the next step.
