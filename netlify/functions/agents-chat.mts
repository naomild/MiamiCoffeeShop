/**
 * POST /api/agents/chat: the Agent Console's only Claude endpoint (docs/04 §4.1).
 *
 * - The Anthropic key is read here, from the ANTHROPIC_API_KEY env var, and never reaches the browser.
 * - System prompts come from netlify/lib/prompts.generated.json, built from .claude/agents, the
 *   agents' preloaded skills and their knowledge/ folders by scripts/build-prompts.ts.
 * - Modes: chat (one agent, streamed), plan (orchestrator, structured JSON), expert / review /
 *   synthesize (team steps, streamed). See netlify/lib/requests.ts.
 * - Streams NDJSON lines: {"t":"text","v":"…"} … then {"t":"done",…} or {"t":"error",…}.
 * - One of the two Free-plan rateLimit rules (the other is auth-login).
 */
import Anthropic from "@anthropic-ai/sdk";
import type { Config } from "@netlify/functions";
import bundle from "../lib/prompts.generated.json";
import { modelFor } from "../lib/models.ts";
import { gateEnabled, hasValidSession, isSameOrigin } from "../lib/session.ts";
import { json } from "../lib/http.ts";
import { LIMITS, ORCHESTRATOR, normalizePlan, parseChatRequest, planSchema, teamPrompt, type ChatRequest } from "../lib/requests.ts";
import agentsList from "../../public/agents.json";

type Bundle = { shared: string; agents: Record<string, { model: string; system: string }> };
const prompts = bundle as Bundle;
const AGENT_IDS = Object.keys(prompts.agents);
const EXPERT_IDS = AGENT_IDS.filter((id) => id !== ORCHESTRATOR);
const ROSTER = (agentsList as { agents: { id: string; displayName: string; role: string }[] }).agents
  .filter((a) => a.id !== ORCHESTRATOR)
  .map((a) => `- ${a.id} (${a.displayName}): ${a.role}`)
  .join("\n");

const DEADLINE_MS = 50_000; // stop before Netlify's 60 s synchronous limit
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

/** Per-mode budget: keep every step comfortably inside one 60 s Function run. */
const BUDGET: Record<ChatRequest["mode"], { effort: "low" | "medium"; maxTokens: number }> = {
  chat: { effort: "medium", maxTokens: 4_000 },
  plan: { effort: "low", maxTokens: 1_500 },
  expert: { effort: "low", maxTokens: 2_500 },
  review: { effort: "low", maxTokens: 2_000 },
  synthesize: { effort: "low", maxTokens: 3_000 },
};

function system(agentId: string): Anthropic.Beta.BetaTextBlockParam[] {
  return [
    { type: "text", text: prompts.shared, cache_control: { type: "ephemeral" } },
    { type: "text", text: prompts.agents[agentId].system, cache_control: { type: "ephemeral" } },
  ];
}

function errorMessage(e: unknown): { status: number; message: string } {
  if (e instanceof Anthropic.AuthenticationError) return { status: 502, message: "The Anthropic API key in Netlify is invalid. Check ANTHROPIC_API_KEY." };
  if (e instanceof Anthropic.PermissionDeniedError) return { status: 502, message: "This API key can't use that model." };
  if (e instanceof Anthropic.RateLimitError) return { status: 429, message: "The Claude API is busy (rate limit). Try again in a minute." };
  if (e instanceof Anthropic.BadRequestError) return { status: 502, message: `The Claude API rejected the request: ${e.message}` };
  if (e instanceof Anthropic.APIError) return { status: 502, message: `Claude API error${e.status ? ` ${e.status}` : ""}. Try again.` };
  return { status: 500, message: "Something went wrong. Try again." };
}

export default async (req: Request): Promise<Response> => {
  if (req.method !== "POST") return json({ error: "Use POST" }, 405, { allow: "POST" });
  if (!isSameOrigin(req)) return json({ error: "Cross-site request refused" }, 403);
  if (gateEnabled(process.env) && !hasValidSession(req.headers.get("cookie"), process.env.SESSION_SECRET)) {
    return json({ error: "Please sign in" }, 401);
  }
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return json({ error: "ANTHROPIC_API_KEY is not set in Netlify (Project configuration → Environment variables)." }, 503);
  if (!req.headers.get("content-type")?.includes("application/json")) return json({ error: "Send JSON" }, 415);
  if (Number(req.headers.get("content-length") ?? 0) > LIMITS.bodyBytes) return json({ error: "Request too large" }, 413);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const parsed = parseChatRequest(body, AGENT_IDS);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  const r = parsed.value;

  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: DEADLINE_MS });
  const agentId = r.mode === "chat" || r.mode === "expert" || r.mode === "review" ? r.agentId : ORCHESTRATOR;
  const model = modelFor(prompts.agents[agentId].model);
  const { effort, maxTokens } = BUDGET[r.mode];
  const messages: Anthropic.Beta.BetaMessageParam[] = r.mode === "chat" ? r.messages : [{ role: "user", content: teamPrompt(r, ROSTER) }];

  // Plan: one short non-streamed call with structured output.
  if (r.mode === "plan") {
    try {
      const msg = await client.beta.messages.create({
        model,
        max_tokens: maxTokens,
        betas: [FALLBACK_BETA],
        fallbacks: "default",
        system: system(agentId),
        output_config: { effort, format: { type: "json_schema", schema: planSchema(EXPERT_IDS) } },
        messages,
      });
      if (msg.stop_reason === "refusal") return json({ error: "The orchestrator declined this question." }, 422);
      const text = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
      let raw: unknown = null;
      try {
        raw = JSON.parse(text);
      } catch {
        /* normalizePlan falls back to a safe default */
      }
      return json({ plan: normalizePlan(raw, EXPERT_IDS), model: msg.model });
    } catch (e) {
      const { status, message } = errorMessage(e);
      console.error("agents-chat plan failed", e instanceof Anthropic.APIError ? e.status : e);
      return json({ error: message }, status);
    }
  }

  // Everything else streams.
  const stream = client.beta.messages.stream({
    model,
    max_tokens: maxTokens,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    system: system(agentId),
    output_config: { effort },
    messages,
  });

  const enc = new TextEncoder();
  const out = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (o: unknown) => controller.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        stream.abort();
      }, DEADLINE_MS);
      try {
        send({ t: "start", agentId, model });
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") send({ t: "text", v: event.delta.text });
        }
        const final = await stream.finalMessage();
        send({
          t: "done",
          stop: final.stop_reason,
          model: final.model,
          usage: {
            input: final.usage.input_tokens,
            output: final.usage.output_tokens,
            cacheRead: final.usage.cache_read_input_tokens ?? 0,
            cacheWrite: final.usage.cache_creation_input_tokens ?? 0,
          },
        });
      } catch (e) {
        if (timedOut) send({ t: "error", message: "Stopped at the time limit. Ask a narrower question or continue the chat." });
        else {
          console.error("agents-chat stream failed", e instanceof Anthropic.APIError ? e.status : e);
          send({ t: "error", message: errorMessage(e).message });
        }
      } finally {
        clearTimeout(timer);
        controller.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(out, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });
};

export const config: Config = {
  path: "/api/agents/chat",
  method: "POST",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
