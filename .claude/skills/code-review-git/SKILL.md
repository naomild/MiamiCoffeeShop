---
name: code-review-git
description: "Review and make changes the MiamiCoffeeShop way: small focused diffs, clear commit messages, follow docs/ and the decisions log, check tests and security before calling work done."
user-invocable: false
---

# Code review and Git workflow

## Making changes
- Keep diffs small and focused, one concern per commit. Explain the why in the commit message.
- Follow `docs/` and `docs/decisions.md`. If your change contradicts them, stop and raise it to the orchestrator instead.
- Run what applies before reporting done: `npm run validate:menu`, `npm test`, and the relevant Playwright specs. Paste the real result.
- Agent Console changes from staff go through **propose → Approve → commit straight to `main`** (D3). Development changes made in Claude Code sessions are committed by the developer running the session.

## Reviewing a change (checklist)
1. **Correctness:** does it do what the task says? Edge cases (sold out plus seasonal, modifiers that remove allergens, Spanish text length)?
2. **Data safety:** any allergen, price or calorie change is deliberate and highlighted.
3. **Security:** no secrets client-side, `requireStaff` on staff endpoints, the allow-list untouched or tightened.
4. **Accessibility:** semantics, contrast, `lang`, and text instead of color-only.
5. **Tests:** new behavior has tests; nothing skipped or disabled to get green.
6. **Docs:** update `docs/` when behavior or a decision changes.

Give findings as `file:line`, the issue, and the suggested fix, most severe first.

---
_Roster skill S31. Owner: `software-architect`. Shared by: `orchestrator`, `meta-agent-builder`, `mobile-pwa-engineer`, `security-engineer`, `agent-console-engineer`, `qa-engineer`, `netlify-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
