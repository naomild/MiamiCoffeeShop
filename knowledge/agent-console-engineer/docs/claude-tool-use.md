# Claude tool use

**Sources** (fetched 2026-12-09):
- Overview: https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview
- `tool_choice` shapes: https://platform.claude.com/docs/en/api/messages (ToolChoiceAuto, Any, Tool, None)

## Key facts from the docs
- **Client tools** run in your application. Claude answers with `stop_reason: "tool_use"` and one or more `tool_use` blocks (`id`, `name`, `input`). You run the tool and send back a `user` message that contains `{type:"tool_result", tool_use_id, content}`.
- **Server tools** (web search, web fetch, code execution, tool search) run on Anthropic's infrastructure. We don't use them in the Console.
- The round trip, as the docs show it:
  1. Request with `tools`.
  2. The response has a `tool_use` block.
  3. Append the assistant `content` **unchanged**, plus a user `tool_result`.
  4. Call again until `stop_reason` is `end_turn`.
- With the default `tool_choice: {type:"auto"}`, Claude decides per turn whether to call a tool. The system prompt steers that. For example, "Use the tools to investigate before responding."
- When required parameters are missing, Opus is more likely to ask for them, and Sonnet may infer a value. **Validate every input on the server.**
- `disable_parallel_tool_use: true` with `auto` gives at most one tool call per turn.
- Tool definitions (names, descriptions, schemas) count as input tokens. Using tools adds a fixed tool-use system prompt: 286 tokens for Opus 5.5 with `auto`/`none`, per the docs table.

## What this means for the Agent Console (propose-only design)
- Our tools never write. `read_file` reads from the allow-listed paths. `propose_menu_change` and `propose_change` **store a proposal** in Blobs and return its id. Only a staff member's Approve commits (see `docs/04-agent-console-and-security.md`).
- Validate tool input on the server again (path allow-list, JSON Schema for `menu.json`), even with `strict: true`. The model's output is untrusted data.
- Keep the tool loop bounded: a maximum number of turns, and the 60 s sync limit. Move longer loops to a background job.
