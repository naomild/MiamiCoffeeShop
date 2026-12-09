# Decisions log

Decisions made by the project lead. The other docs have been updated to match. When a doc and this log disagree, **this log wins** until the doc is fixed.

| # | Date | Decision | Affects |
|---|---|---|---|
| D1 | 2026-12-09 | **Architecture:** a PWA on Netlify with a static front end, Netlify Functions for the Claude, GitHub and USDA calls, Netlify Blobs for live state, and **no other servers**. `data/menu.json` in the repo is the single source of truth. | all docs |
| D2 | 2026-12-09 | **No live nutrition lookups for customers.** USDA FoodData Central is called only from the staff-only `nutrition-estimate` Netlify Function, and results are saved in `data/menu.json` (marked `estimated` until staff confirm). For allergy questions, the app **links out to the FDA's Food Allergies page** (https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies) instead of giving advice. | [01](01-use-case-and-menu-data-model.md) §1.4–1.5, [03](03-architecture.md), [04](04-agent-console-and-security.md) |
| D3 | 2026-12-09 | **Approve commits straight to main** for every allowed change, including code under `src/`. **There's no pull-request step** in the Agent Console. The server-side path allow-list and the build checks (schema validation and tests) still apply, and files on the deny-list can't be changed through the Console at all. | [03](03-architecture.md) §3.3, [04](04-agent-console-and-security.md) §4.4–4.5, [expert-roster](expert-roster.md) §4 |
| D4 | 2026-12-09 | **Stay on the Netlify Free plan for now.** Don't rely on paid features: no Netlify site password protection, so we use our own staff password gate. Functions `rateLimit` **is available on Free, but limited to 2 code-based rules per project** ([Netlify: Rate limiting, Availability](https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/)). We spend them on `/api/auth/login` and `/api/agents/chat`. Every other limit uses per-session or per-IP counters in Netlify Blobs, and `/api/availability` relies on CDN caching. | [03](03-architecture.md) §3.2/§3.5, [04](04-agent-console-and-security.md) §4.5 |
| D5 | 2026-12-09 | **GitHub access uses a fine-grained personal access token** limited to `naomild/MiamiCoffeeShop`, with **Contents: Read and write** only, and an **expiration date** (rotate before it expires). **No GitHub App for now.** | [04](04-agent-console-and-security.md) §4.5 |
| D6 | 2026-12-09 | **Prices are shown before tax**, with the 7% sales-tax note in both languages. **The app doesn't calculate tax.** | [01](01-use-case-and-menu-data-model.md) §1.7 |
| D7 | 2026-12-09 | **The agent team is built as Claude Code project subagents** in `.claude/agents/` (the 12 roles in the [expert roster](expert-roster.md)), with project skills in `.claude/skills/<skill>/SKILL.md` preloaded through each agent's `skills:` field. The orchestrator runs experts in parallel, and experts hand work to each other **only through the orchestrator**. See the root `CLAUDE.md`. | `.claude/`, `CLAUDE.md` |

## Open questions (not yet decided)

- Wording of the "gluten-free" tag on a shared-equipment bar: keep "Gluten-free", or say "Made without gluten ingredients"? ([01](01-use-case-and-menu-data-model.md) §1.5)
- Native-speaker review of the Spanish allergen and calorie statements.
- Per-person staff accounts instead of one shared password (would make the audit log show who approved).
- Confirm the 7% rate and the pre-tax display with the shop's accountant or the Florida Department of Revenue.
