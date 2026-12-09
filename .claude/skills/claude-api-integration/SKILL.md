---
name: claude-api-integration
description: "Call the Claude Messages API from Netlify Functions for the Agent Console: model mapping, streaming, strict custom tools, prompt caching, effort, refusal fallbacks, usage and budget tracking."
user-invocable: false
---

# Claude API integration (Agent Console)

Source: `docs/04-agent-console-and-security.md` §4.1–4.3. Check details against the official docs (https://platform.claude.com/docs) before coding.

## Basics
- Use the official SDK `@anthropic-ai/sdk`. `new Anthropic()` reads `ANTHROPIC_API_KEY`. Call it **only from Functions**.
- Model mapping (server-side, from the agent's frontmatter): `opus`/`inherit`/missing → `claude-opus-5-5`, `sonnet` → `claude-sonnet-5-5`, `haiku` → `claude-haiku-5-5`. Never accept a model from the browser.
- The system prompt is the agent body, plus its preloaded skills, plus the Console rules. Mark it with `cache_control: { type: "ephemeral" }` (prompt caching).

## Chat (synchronous, 60 s limit)
- Use streaming: `client.beta.messages.stream({...})`. Send text deltas to the browser as SSE, then `finalMessage()` to save the history and usage.
- Set `output_config: { effort: "low" }` (or `"medium"`) and a moderate `max_tokens` for chat.
- With Claude Opus 5.5, enable refusal fallbacks: `betas: ["server-side-fallback-2026-07-01"], fallbacks: "default"`. Always check `stop_reason` (`refusal`, `max_tokens`, `tool_use`) before using the content.
- Keep history in Blobs server-side. The browser sends only the new user message.

## Tools
- Custom tools with `strict: true` and `tool_choice: auto` (forced tool choice returns a 400 on current models): `read_file`, `propose_menu_change` (server-applied operations), and `propose_change`.
- Validate every tool input yourself, then return `tool_result` blocks (with `is_error: true` on failure) in a single user message.
- Parse tool inputs as JSON; never string-match them.

## Cost control
Sum `usage` tokens × price per model into the Blobs daily budget (`AGENT_DAILY_BUDGET_USD`), and set a monthly spend limit in the Claude Console.

---
_Roster skill S21. Owner: `agent-console-engineer`. Shared by: `meta-agent-builder`, `software-architect`, `security-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
