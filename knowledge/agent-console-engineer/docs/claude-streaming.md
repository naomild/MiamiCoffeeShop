# Claude streaming (server-sent events)

**Source** (fetched 2026-12-09): https://platform.claude.com/docs/en/build-with-claude/streaming

## Key facts from the docs
- Set `"stream": true`, or use the SDK's `client.messages.stream(...)`. The response is SSE: each event has an `event:` name and a JSON `data:` line whose `type` matches.
- Event order:
  1. `message_start`: a Message with empty `content`.
  2. For each content block: `content_block_start`, then any number of `content_block_delta` events, then `content_block_stop`. A block's `index` is its position in the final `content` array.
  3. One or more `message_delta` events: top-level changes, such as `stop_reason` and `usage`.
  4. `message_stop`.
- `ping` events can appear anywhere. `error` events can arrive mid-stream (for example `overloaded_error`, which would be HTTP 529 without streaming). The SDK turns an `error` event into a thrown error.
- "New event types may be added, and your code should handle unknown event types gracefully."
- Delta types:
  - `text_delta` carries `text`.
  - `input_json_delta` carries `partial_json`. It is a **string fragment**, so accumulate fragments and parse once at `content_block_stop`. The final `tool_use.input` is always an object.
  - `thinking_delta` carries `thinking`, and a `signature_delta` arrives just before the block's stop.
- Some blocks arrive whole, with no deltas: `redacted_thinking`, server tool results, and the `fallback` block at each model boundary of a server-side fallback.
- The SDK's `stream.finalMessage()` (TypeScript) or `get_final_message()` (Python) collects the whole stream into the same `Message` that `create()` returns. The docs recommend streaming for large `max_tokens`, to avoid HTTP timeouts.

## What this means for the Agent Console
- The chat Function streams Claude's text deltas to the browser as our **own** SSE (`text/event-stream`), then calls `finalMessage()` to save history and usage to Blobs.
- Ignore unknown event types instead of throwing.
- Never forward raw tool input to the browser until it is complete and validated.
- Netlify synchronous functions have a **60 s** limit (see `knowledge/netlify-engineer`). A long agent task becomes a background job instead (`long-running-agent-jobs` skill).
- `examples/01-sse-accumulator.ts` shows a correct accumulator, tested against the event shapes quoted above.
