# Claude Code: subagent files and frontmatter

Sources (fetched 2026-12-09):
- Claude Code, Create custom subagents (Frontmatter reference, "Subagent files Claude Code skips", Preload skills): https://code.claude.com/docs/en/sub-agents
- Claude Code, Tools reference: https://code.claude.com/docs/en/tools-reference

## Key facts
- Subagents are Markdown files with YAML frontmatter; project subagents live in `.claude/agents/` (scanned recursively; identity comes only from `name`, not the filename or folder).
- **Only `name` and `description` are required.** `name`: up to 256 characters, no `:` (reserved for plugin scopes).
- Other fields: `tools`, `disallowedTools`, `model` (`sonnet`, `opus`, `haiku`, `fable`, a full model ID, or `inherit`), `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `hooks`, `memory`, `background`, `omitClaudeMd`, `effort`, `isolation: worktree`, `color`, `initialPrompt`, `experimental`.
- **Unknown fields are ignored without an error**, and field names are camelCase and must match exactly (`disallowedTools`, not `disallowed_tools`). Our `personality` field is therefore ignored by Claude Code and only read by `scripts/build-agents.ts`.
- `tools` omitted → inherits every tool available to subagents. If no entry resolves to a tool, the subagent usually fails to launch.
- `skills` **preloads the full content** of each listed skill at startup (not just its description). Skills with `disable-model-invocation: true` can't be preloaded.
- The body becomes the subagent's **system prompt**; the subagent does **not** get the Claude Code system prompt or the caller's conversation.
- Claude Code **skips** an agent file when the opening `---` isn't the first line, or when it has a `name` but no `description` (reason goes to the debug log, visible with `--debug`).
- Keep `description` short: all custom subagent descriptions load into context (warning above 15,000 tokens combined). Put detail in the body.
- `Agent(type, …)` in `tools` restricts spawnable types only for an agent run as the main thread (`claude --agent`).

## What this means for MiamiCoffeeShop
- Agent files are generated from `scratchpad/gen/generate.py`-style templates in development sessions, but the files in `.claude/agents/` are the source of truth for Claude Code and for `scripts/build-agents.ts`.
- Every agent file must: start with `---`, have `name`, `description`, `model`, `tools`, `skills` (all existing in `.claude/skills/`), `personality`, and a **"Before you answer"** section pointing at `knowledge/<name>/`. `examples/03-check-team.mjs` checks all of this.
