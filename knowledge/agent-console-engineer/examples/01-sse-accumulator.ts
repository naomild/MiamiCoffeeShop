/**
 * Example 1: accumulate a Claude streaming response correctly.
 *
 * What good looks like:
 *  - parse SSE frames (`event:` + `data:`), skip `ping`, ignore unknown event types
 *  - collect `text_delta` per block index, collect `input_json_delta` strings and
 *    JSON.parse them only at `content_block_stop`
 *  - take `stop_reason` and `usage` from `message_delta`
 *  - turn an `error` event into a thrown error
 * Event shapes follow https://platform.claude.com/docs/en/build-with-claude/streaming
 * In production the SDK's `stream.finalMessage()` does this for you; this shows what it
 * means, and is what our Function's browser-facing relay must get right.
 *
 * Run: node knowledge/agent-console-engineer/examples/01-sse-accumulator.ts
 */
import assert from "node:assert/strict";

type Block =
  | { type: "text"; text: string }
  | { type: "tool_use"; id: string; name: string; input: unknown; _json?: string };

export function accumulate(sse: string) {
  const blocks: Block[] = [];
  let stopReason: string | null = null;
  let usage: Record<string, number> = {};
  for (const frame of sse.split(/\n\n+/)) {
    const dataLine = frame.split("\n").find((l) => l.startsWith("data:"));
    if (!dataLine) continue;
    const ev = JSON.parse(dataLine.slice(5).trim());
    switch (ev.type) {
      case "message_start":
        usage = { ...ev.message.usage };
        break;
      case "content_block_start":
        blocks[ev.index] = ev.content_block.type === "tool_use"
          ? { ...ev.content_block, _json: "" }
          : { ...ev.content_block };
        break;
      case "content_block_delta": {
        const b = blocks[ev.index];
        if (ev.delta.type === "text_delta" && b.type === "text") b.text += ev.delta.text;
        if (ev.delta.type === "input_json_delta" && b.type === "tool_use") b._json += ev.delta.partial_json;
        break;
      }
      case "content_block_stop": {
        const b = blocks[ev.index];
        if (b.type === "tool_use") {
          b.input = b._json ? JSON.parse(b._json) : {};
          delete b._json;
        }
        break;
      }
      case "message_delta":
        stopReason = ev.delta.stop_reason ?? stopReason;
        usage = { ...usage, ...ev.usage };
        break;
      case "error":
        throw new Error(`${ev.error.type}: ${ev.error.message}`);
      case "ping":
      case "message_stop":
        break;
      default:
        break; // docs: new event types may be added; handle unknown types gracefully
    }
  }
  return { content: blocks, stopReason, usage };
}

// ---- self-check with a recorded-style stream (no network, no API key) ----
const frame = (event: string, data: object) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
const stream =
  frame("message_start", { type: "message_start", message: { id: "msg_1", content: [], usage: { input_tokens: 812, output_tokens: 1 } } }) +
  frame("content_block_start", { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }) +
  frame("ping", { type: "ping" }) +
  frame("content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "I'll propose " } }) +
  frame("content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "the price change." } }) +
  frame("content_block_stop", { type: "content_block_stop", index: 0 }) +
  frame("content_block_start", { type: "content_block_start", index: 1, content_block: { type: "tool_use", id: "toolu_1", name: "propose_menu_change", input: {} } }) +
  frame("content_block_delta", { type: "content_block_delta", index: 1, delta: { type: "input_json_delta", partial_json: '{"itemId":"cafe' } }) +
  frame("content_block_delta", { type: "content_block_delta", index: 1, delta: { type: "input_json_delta", partial_json: 'cito","priceCents":200}' } }) +
  frame("content_block_stop", { type: "content_block_stop", index: 1 }) +
  frame("some_future_event", { type: "some_future_event" }) +
  frame("message_delta", { type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 41 } }) +
  frame("message_stop", { type: "message_stop" });

const msg = accumulate(stream);
assert.equal(msg.stopReason, "tool_use");
assert.deepEqual(msg.content[0], { type: "text", text: "I'll propose the price change." });
assert.deepEqual(msg.content[1], { type: "tool_use", id: "toolu_1", name: "propose_menu_change", input: { itemId: "cafecito", priceCents: 200 } });
assert.equal(msg.usage.input_tokens, 812);
assert.equal(msg.usage.output_tokens, 41);
assert.throws(
  () => accumulate(frame("error", { type: "error", error: { type: "overloaded_error", message: "Overloaded" } })),
  /overloaded_error/,
);
console.log("01-sse-accumulator: OK");
