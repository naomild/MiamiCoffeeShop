---
name: project-docs
description: "Know where MiamiCoffeeShop's source-of-truth docs are and how to use them: the decisions log, docs 01–05, the expert roster, the schema examples, and how to keep them current."
user-invocable: false
---

# Project documentation literacy

`docs/` is the **source of truth**. Read before acting; cite instead of inventing.

| File | Use it for |
|---|---|
| `docs/decisions.md` | **Read first.** Decisions D1–D7 and open questions. It wins over the other docs. |
| `docs/README.md` | Index and key decisions at a glance |
| `docs/01-use-case-and-menu-data-model.md` | User stories, menu fields, search and filters, USDA estimates, FDA calorie and allergen rules, prices and tax |
| `docs/examples/menu.schema.json`, `menu.sample.json` | The schema contract and a valid example |
| `docs/02-pwa-installability-and-offline.md` | Manifest, iOS and Android install, caching, updates, Capacitor (not used) |
| `docs/03-architecture.md` | Static + Functions + Blobs, Netlify limits, build pipeline, sold-out toggle, env vars, repo layout |
| `docs/04-agent-console-and-security.md` | Agent list, chat, proposals, Approve → commit, security, long jobs |
| `docs/05-testing-and-accessibility.md` | Test layers and WCAG 2.2 AA requirements |
| `docs/expert-roster.md` | Who owns what: roles, the skill matrix, phase leads, Console permissions |
| `CLAUDE.md` (repo root) | How the agent team works |

## Keeping docs current
- When behavior or a decision changes, update the affected doc in the same piece of work, and add or adjust the entry in `decisions.md` (the lead accepts decisions).
- When a fact in the docs is uncertain or out of date (limits, model IDs, API fields), verify it against the official source and note the date.
- Never delete an open question without recording its answer.

---
_Roster skill S32. Owner: `orchestrator`. Shared by: `meta-agent-builder`, `software-architect`, `mobile-pwa-engineer`, `security-engineer`, `agent-console-engineer`, `ui-designer-apple-liquid-glass`, `ux-designer-apple-hig`, `qa-engineer`, `netlify-engineer`, `menu-data-nutrition-steward`, `bilingual-content-editor`. Source of truth: `docs/` (see `docs/decisions.md` first)._
