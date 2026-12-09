# Claude Messages API: the request and response you build on

**Sources** (fetched 2026-12-09):
- API reference, Messages: https://platform.claude.com/docs/en/api/messages
- Create a Message: https://platform.claude.com/docs/en/api/http/messages/create

## Key facts from the docs
- Two endpoints matter: `POST /v1/messages` creates a message; `POST /v1/messages/count_tokens` counts tokens without generating.
- The reference page is versioned. It shows **API version 2026-10-21** as current. The SDK sets the `anthropic-version` header for you.
- `stop_reason` is one of: `end_turn`, `max_tokens`, `stop_sequence`, `tool_use`, `pause_turn`, `refusal`, `model_context_window_exceeded`. Check it **before** you use `content`.
- `tool_choice` has four shapes: `{type:"auto"}`, `{type:"any"}`, `{type:"tool", name}`, `{type:"none"}`. `auto` and `any` accept `disable_parallel_tool_use: true`: with `auto` the model then makes **at most one** tool call per turn; with `any`, exactly one.
- Prompt caching: put `cache_control: { type: "ephemeral" }` on a content block (for example the long system prompt). `ttl` can be `"5m"` (default) or `"1h"`.
- Images go in as `{type:"image", source:{type:"base64", media_type, data}}`. Allowed media types: `image/jpeg`, `image/png`, `image/gif`, `image/webp`. PDFs: `{type:"base64", media_type:"application/pdf"}`.

## What this means for the Agent Console
- One Netlify Function (`/api/agents/chat`) builds the request on the **server**: the system prompt (agent body plus preloaded skills plus Console rules) goes first and carries `cache_control`.
- Handle every `stop_reason`:
  - `tool_use`: run our tools (propose-only), then send `tool_result` blocks back.
  - `max_tokens`: tell staff the answer was cut off.
  - `refusal`: show a neutral message and keep the history.
  - `pause_turn`: continue the turn.
  - `model_context_window_exceeded`: trim older history.
- Our own repo skill (`.claude/skills/claude-api-integration`) adds the project rules. Use `tool_choice: auto` with `strict: true` tools; the skill records that a forced tool choice returns a 400 on current models. **Not re-verified this session.** Re-check before relying on `any` or `tool`.
- The API key is read only inside the Function (`ANTHROPIC_API_KEY`), never sent to the browser. See `docs/04-agent-console-and-security.md`.
