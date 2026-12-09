---
name: diff-review-ux
description: "Design and build the Agent Console proposal review: readable diffs (JSON-aware for menu.json), highlighted allergen and price changes, validation results, Approve/Reject flow and audit trail."
user-invocable: false
---

# Diff and change-review UX

Source: `docs/04-agent-console-and-security.md` §4.3–4.5.

## The proposal screen
1. **Header:** the agent (name and persona), summary, time, files touched, and the status (`pending` / `committed` / `rejected` / `stale`).
2. **Risk box first:** list every change to `allergens`, `mayContain`, `dietaryTags`, prices and calories, with before → after, in plain language (both languages if the copy changed). Show this before the raw diff.
3. **Validation:** schema result (pass/fail with errors), business rules, and path allow-list result.
4. **Diff:** for `menu.json`, a **semantic diff** per item ("Iced Oat Milk Lavender Latte: added; Medium $5.75, 210 Cal (estimated)") plus the full unified diff underneath, **never truncated**. For code, side-by-side diffs with syntax highlighting. For images, a preview before and after.
5. **Actions:**
   - **Approve:** "commits straight to main and goes live in about 2 min". A confirm step repeats the risk box.
   - **Reject:** with an optional reason, which goes back to the agent.
   - **Ask agent to revise.**
6. **After commit:** links to the commit and the Netlify deploy, plus a live status.

## Accessibility
The diff is readable by screen readers: added and removed lines are labeled with text ("Added:", "Removed:"), not color alone. Keyboard shortcuts are optional and never required.

Every action is appended to `audit-log`.

---
_Roster skill S24. Owner: `agent-console-engineer`. Shared by: `security-engineer`, `ux-designer-apple-hig`, `menu-data-nutrition-steward`. Source of truth: `docs/` (see `docs/decisions.md` first)._
