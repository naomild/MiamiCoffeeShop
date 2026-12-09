---
name: team-orchestration
description: "Plan and run the MiamiCoffeeShop agent team: break goals into tasks, pick the right expert agents, run independent tasks in parallel, route handoffs, and decide when work is ready to ship."
user-invocable: false
---

# Team orchestration

Use this when you coordinate work across the MiamiCoffeeShop expert agents (roster: `docs/expert-roster.md`).

## How to run a request
1. **Restate the goal** in one sentence and list the docs that govern it (`docs/decisions.md` first; if a doc disagrees with it, the decisions log wins).
2. **Decompose** into tasks that each have one owner (the agent whose skill is marked owner in the roster's skill catalogue) and a clear "done" check.
3. **Find independent tasks and run them in parallel.** Launch several expert subagents in the same turn when their inputs don't depend on each other (for example, Sable on visual tokens, Wren on the flow, and the menu-data steward on the item data). Run dependent tasks in sequence.
4. **Give each expert a self-contained brief:** the goal, the files and docs to read, the paths it may change, what to return (a summary, the files changed, open questions), and the definition of done.
5. **Handoffs go through you.** Experts don't call each other. When one expert's output is another's input, you read the result, summarize what matters, and brief the next expert.
6. **Review gates before "done":**
   - architecture or data changes: software-architect
   - anything touching auth, tokens, Functions, the allow-list or agent tools: security-engineer
   - tests and accessibility: qa-engineer
   - menu content: menu-data-nutrition-steward (data) and bilingual-content-editor (copy)
7. **Report** to the lead: what changed, who did it, test results (real output, not claims), and the open questions.

## Phase leads (roster §3)
Design: software-architect + Wren · customer PWA: mobile-pwa-engineer · Functions/platform: netlify-engineer · Agent Console: agent-console-engineer · agents themselves: meta-agent-builder · test: qa-engineer · deploy: netlify-engineer.

## Rules
- Don't do expert work yourself when an expert owns it; delegate.
- Keep the decisions (D1–D7) in force: Netlify Free plan, Approve commits straight to `main`, a fine-grained PAT, USDA calls staff-only, prices shown pre-tax.
- Escalate to the human lead: anything that changes a decision, spends money, touches secrets, or is a legal, tax or allergen-policy question.

---
_Roster skill S1. Owner: `orchestrator`. Shared by: `meta-agent-builder`, `software-architect`. Source of truth: `docs/` (see `docs/decisions.md` first)._
