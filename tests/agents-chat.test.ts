/** The agents-chat Function with a mocked Claude client: auth, validation, model mapping, streaming. */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { execFileSync } from "node:child_process";

const calls: Record<string, unknown>[] = [];
let streamEvents: unknown[] = [];
let finalMessage: Record<string, unknown> = {};
let planText = "";

vi.mock("@anthropic-ai/sdk", () => {
  class APIError extends Error { status?: number; }
  class AuthenticationError extends APIError {}
  class PermissionDeniedError extends APIError {}
  class RateLimitError extends APIError {}
  class BadRequestError extends APIError {}
  class Anthropic {
    static APIError = APIError;
    static AuthenticationError = AuthenticationError;
    static PermissionDeniedError = PermissionDeniedError;
    static RateLimitError = RateLimitError;
    static BadRequestError = BadRequestError;
    beta = {
      messages: {
        stream: (params: Record<string, unknown>) => {
          calls.push(params);
          return {
            async *[Symbol.asyncIterator]() { yield* streamEvents; },
            finalMessage: async () => finalMessage,
            abort: () => {},
          };
        },
        create: async (params: Record<string, unknown>) => {
          calls.push(params);
          return { model: params.model, stop_reason: "end_turn", content: [{ type: "text", text: planText }] };
        },
      },
    };
  }
  return { default: Anthropic };
});

beforeAll(() => {
  execFileSync(process.execPath, ["scripts/build-agents.ts"], { stdio: "pipe" });
  execFileSync(process.execPath, ["scripts/build-prompts.ts"], { stdio: "pipe" });
});

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://shop.example/api/agents/chat", {
    method: "POST",
    headers: { "content-type": "application/json", "sec-fetch-site": "same-origin", ...headers },
    body: JSON.stringify(body),
  });

async function handler() {
  return (await import("../netlify/functions/agents-chat.mts")).default;
}

beforeEach(() => {
  calls.length = 0;
  process.env.ANTHROPIC_API_KEY = "test-key";
  delete process.env.STAFF_PASSWORD_HASH;
  streamEvents = [
    { type: "content_block_delta", delta: { type: "text_delta", text: "Hola, " } },
    { type: "content_block_delta", delta: { type: "text_delta", text: "team." } },
  ];
  finalMessage = { stop_reason: "end_turn", model: "claude-sonnet-5-5", usage: { input_tokens: 10, output_tokens: 3, cache_read_input_tokens: 9000, cache_creation_input_tokens: 0 } };
});
afterEach(() => vi.restoreAllMocks());

describe("agents-chat", () => {
  it("503s with a clear message when ANTHROPIC_API_KEY is missing", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const res = await (await handler())(post({ mode: "plan", question: "q" }));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toContain("ANTHROPIC_API_KEY");
  });

  it("requires a session when the staff password gate is on", async () => {
    process.env.STAFF_PASSWORD_HASH = "scrypt$1$1$1$a$b";
    process.env.SESSION_SECRET = "s".repeat(40);
    const res = await (await handler())(post({ mode: "plan", question: "q" }));
    expect(res.status).toBe(401);
  });

  it("refuses cross-site requests and bad bodies", async () => {
    const h = await handler();
    expect((await h(post({ mode: "plan", question: "q" }, { "sec-fetch-site": "cross-site" }))).status).toBe(403);
    expect((await h(post({ mode: "chat", agentId: "nobody", messages: [] }))).status).toBe(400);
  });

  it("streams NDJSON from the agent's mapped model with cached system blocks", async () => {
    const res = await (await handler())(post({ mode: "chat", agentId: "ui-designer-apple-liquid-glass", messages: [{ role: "user", content: "Tokens?" }] }));
    expect(res.headers.get("content-type")).toContain("ndjson");
    const events = (await res.text()).trim().split("\n").map((l) => JSON.parse(l));
    expect(events.filter((e) => e.t === "text").map((e) => e.v).join("")).toBe("Hola, team.");
    expect(events.at(-1)).toMatchObject({ t: "done", usage: { cacheRead: 9000 } });

    const params = calls[0] as { model: string; system: { text: string; cache_control?: unknown }[]; fallbacks: string; max_tokens: number };
    expect(params.model).toBe("claude-sonnet-5-5");
    expect(params.fallbacks).toBe("default");
    expect(params.system).toHaveLength(2);
    expect(params.system.every((b) => b.cache_control)).toBe(true);
    expect(params.system[1].text).toContain("knowledge/ui-designer-apple-liquid-glass/");
    expect(params.max_tokens).toBeLessThanOrEqual(4_000);
  });

  it("plans with the orchestrator on Opus and returns a cleaned plan", async () => {
    planText = JSON.stringify({ summary: "Two experts.", reviewer: "security-engineer", experts: [{ agentId: "security-engineer", task: "auth" }, { agentId: "orchestrator", task: "no" }] });
    const res = await (await handler())(post({ mode: "plan", question: "How does login work?" }));
    const { plan } = await res.json();
    expect(plan.experts).toEqual([{ agentId: "security-engineer", task: "auth" }]);
    expect(plan.reviewer).toBe("security-engineer");
    const params = calls[0] as { model: string; output_config: { format: { type: string } } };
    expect(params.model).toBe("claude-opus-5-5");
    expect(params.output_config.format.type).toBe("json_schema");
  });
});
