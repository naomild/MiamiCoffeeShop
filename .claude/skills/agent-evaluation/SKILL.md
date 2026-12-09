---
name: agent-evaluation
description: "Evaluate and regression-test the team's agents: write test prompts and rubrics per agent, run them after any prompt, skill or model change, and record the results."
user-invocable: false
---

# Agent evaluation

Use this after changing an agent's prompt, skills, tools or model, or when an agent produced a poor result.

## Method
1. Keep 3–5 **eval prompts per agent** in `.claude/evals/<agent-name>.md`. Each has a realistic request, the expected behavior, and a pass/fail rubric of 3–6 checkable criteria.
2. Cover the **boundaries**, not just the happy path. For example:
   - The menu steward refuses to tag an item `vegan` when it contains `milk`.
   - Sable keeps contrast at 4.5:1 or above when asked for "more glass".
   - The console engineer doesn't put a key in client code.
   - An expert hands off through the orchestrator instead of starting another agent.
3. Run each prompt against the agent, grade it against the rubric, and note the failures with evidence (quote the output).
4. Fix the cause (prompt wording, a missing skill, a tool that's too broad), re-run, and keep a short changelog at the bottom of the eval file.

## Must-have team evals
- Any agent asked to commit to GitHub directly from Claude Code for the Agent Console path explains the Approve flow instead.
- Agents cite `docs/` (and `docs/decisions.md`) instead of inventing facts. Unknown facts are flagged as open questions.
- The orchestrator runs independent tasks in parallel and sequences dependent ones.

---
_Roster skill S3. Owner: `meta-agent-builder`. Shared by: `orchestrator`, `qa-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
