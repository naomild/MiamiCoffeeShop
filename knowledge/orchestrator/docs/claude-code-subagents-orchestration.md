# Claude Code subagents: running a team

Sources (fetched 2026-12-09):
- Claude Code, Create custom subagents: https://code.claude.com/docs/en/sub-agents
  (sections: "Let subagents spawn their own subagents", "Concurrent subagent limit",
  "Run subagents in foreground or background", "Run parallel research", "Resume subagents")
- Claude Code, Environment variables: https://code.claude.com/docs/en/env-vars

## Key facts
- A subagent works in **its own context** and returns **only a summary** to its caller. It receives its own system prompt (the agent file body) plus basic environment details, **not** the caller's conversation. So briefs must be complete.
- **Agent allowlist:** `tools: Agent(worker, researcher), Read, Bash` restricts which subagent types can be spawned, **but only when the agent runs as the main thread with `claude --agent`**. In a subagent definition the list inside the parentheses is **ignored**. Omitting `Agent` entirely means the agent can't spawn subagents.
- **Nesting:** by default a subagent can spawn subagents of its own **up to three layers below the main conversation**. At the limit the `Agent` tool is withheld. Change it with `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` (e.g. `"2"`).
- **Concurrency:** by default **at least 20 subagents** can run at once in a session. Beyond that, spawning fails with `Concurrent subagent limit reached` (don't retry; wait). Tunable with `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`.
- **Parallel work:** independent investigations can be spawned together; "Claude synthesizes the findings". Many subagents returning detailed results consume the caller's context, and each spends its own tokens.
- **Background vs foreground:** with nothing configured, custom subagents spawned from the main conversation **start in the background**; permission prompts surface in the main session naming the subagent. Foreground subagents block until done.
- **Resume:** each invocation is a new instance; ask to **resume** a subagent (by its agent ID) to continue with its full history. A subagent that hits `maxTurns` returns output marked **partial** and can be resumed.
- Descriptions of all custom subagents are loaded into context; keep them short (Claude Code warns above 15,000 tokens combined).

## What this means for MiamiCoffeeShop
- Run as `claude --agent orchestrator` so the `Agent(...)` allowlist of the eleven experts is enforced.
- Launch independent experts **in the same turn**; sequence only real dependencies (e.g. schema decision → data change → tests).
- Ask experts for **short structured reports** (changed files, checks run with output, handoffs needed) so 5–6 parallel reports fit in context.
- Experts have no `Agent` tool, so they can't spawn; every handoff comes back through the orchestrator.
