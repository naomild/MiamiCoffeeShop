# Claude models: IDs, effort and limits

**Source** (fetched 2026-12-09): https://platform.claude.com/docs/en/about-claude/models/overview

## Current lineup (from the docs table)
| Model | API ID | Default effort | Context | Max output | Price per MTok (in/out) |
|---|---|---|---|---|---|
| Claude Fable 5.2 | `claude-fable-5-2` | high | 1M | 128K | $8 / $40 |
| Claude Opus 5.5 | `claude-opus-5-5` | medium | 1M | 128K | $4 / $20 |
| Claude Sonnet 5.5 | `claude-sonnet-5-5` | high | 1M | 128K | $2 / $10 |
| Claude Haiku 5.5 | `claude-haiku-5-5` | medium | 1M | 128K | from $0.10 / from $0.50 |

- The docs say: "If you're unsure which model to use, start with Claude Opus 5.5." Use Fable 5.2 for demanding reasoning and long-horizon agentic work.
- Thinking is **adaptive** on all four. It is "always on" for Fable 5.2 and Opus 5.5.
- `GET /v1/models` lists models with `max_input_tokens`, `max_tokens` and a `capabilities` object. Read `capabilities.thinking.types.disabled.supported` before sending `thinking: {type:"disabled"}`. On Sonnet 5.5 it is `false`, so that request returns a 400.
- Retirement: none sooner than Sept–Nov 2027 for the current four.

## What this means for the Agent Console
- `public/agents.json` carries each agent's `model` alias from `.claude/agents/*.md` (`opus`, `sonnet`, `haiku`, `inherit`). The chat Function maps it:
  - `opus` → `claude-opus-5-5`
  - `sonnet` → `claude-sonnet-5-5`
  - `haiku` → `claude-haiku-5-5`
  - `inherit` → the Console default, `claude-opus-5-5`
- Keep this map in **one** server-side constant so a model change is a one-line diff.
- For budgets, `usage` on every response gives input and output tokens. Multiply by the prices above for a rough cost per chat. Record it in Blobs, never in logs with content.
