---
name: agent-design
description: "Write and improve Claude Code subagents and skills for this repo: frontmatter (name, description, model, tools, skills, personality), personas, system prompts, least-privilege tool lists."
user-invocable: false
---

# Agent design and prompt engineering

Use this when you create or edit `.claude/agents/*.md` or `.claude/skills/*/SKILL.md`.

## Subagent file format (Claude Code)
- YAML frontmatter between `---` lines **on the first line of the file**, then the system prompt in Markdown.
- Required: `name` (lowercase-hyphen, no `:`) and `description` (when Claude should delegate to it).
- Used here: `model` (`opus` / `sonnet` / `haiku`), `tools` (comma-separated, least privilege), `skills` (a YAML list of project skill names to preload in full), `color`.
- Our own field: `personality` (a one-line persona). Claude Code ignores unknown fields; `scripts/build-agents.ts` reads it for the Agent Console (`docs/04-agent-console-and-security.md` §4.1).
- Field names must match exactly (camelCase such as `disallowedTools`, `maxTurns`). A typo is silently ignored.

## Skill file format
- `.claude/skills/<skill-name>/SKILL.md`. The folder name is the skill name (lowercase, hyphens).
- Frontmatter: `name`, `description` (the key use case first; description plus `when_to_use` is truncated at 1,536 characters). Use `user-invocable: false` for background knowledge.
- Never set `disable-model-invocation: true` on a skill that agents preload: preloading is then blocked.

## Team conventions
- **Only the orchestrator gets the `Agent` tool.** Experts never start other agents, so handoffs go through the orchestrator.
- Expert tool lists: read-only advisors get `Read, Grep, Glob`. Builders add `Edit, Write`. Add `Bash` only to agents that run builds or tests.
- Every system prompt states: the job, the boundaries (what not to do), the files it may change in development, the paths it may **propose** in the Agent Console (roster §4), and what to return to the orchestrator.
- Keep the roster (`docs/expert-roster.md`) and `.claude/` in sync: when you add a skill to an agent, update the roster matrix too.
- Prompts should be direct and specific, describe the desired behavior, and avoid shouting (ALL CAPS) or long lists of prohibitions.

---
_Roster skill S2. Owner: `meta-agent-builder`. Shared by: `orchestrator`, `security-engineer`, `agent-console-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
