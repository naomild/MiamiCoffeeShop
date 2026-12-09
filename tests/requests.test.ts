import { describe, expect, it } from "vitest";
import { normalizePlan, parseChatRequest, planSchema, teamPrompt } from "../netlify/lib/requests.ts";

const AGENTS = ["orchestrator", "software-architect", "security-engineer", "qa-engineer", "bilingual-content-editor"];

describe("parseChatRequest", () => {
  it("accepts an alternating chat that ends with the user", () => {
    const r = parseChatRequest({ mode: "chat", agentId: "qa-engineer", messages: [{ role: "user", content: "hi" }, { role: "assistant", content: "hello" }, { role: "user", content: "tests?" }] }, AGENTS);
    expect(r.ok).toBe(true);
  });
  it("rejects unknown agents, bad roles and non-alternating history", () => {
    expect(parseChatRequest({ mode: "chat", agentId: "nobody", messages: [{ role: "user", content: "x" }] }, AGENTS)).toMatchObject({ ok: false });
    expect(parseChatRequest({ mode: "chat", agentId: "qa-engineer", messages: [{ role: "system", content: "x" }] }, AGENTS)).toMatchObject({ ok: false });
    expect(parseChatRequest({ mode: "chat", agentId: "qa-engineer", messages: [{ role: "user", content: "a" }, { role: "user", content: "b" }] }, AGENTS)).toMatchObject({ ok: false });
    expect(parseChatRequest({ mode: "chat", agentId: "qa-engineer", messages: [{ role: "user", content: "a" }, { role: "assistant", content: "b" }] }, AGENTS)).toMatchObject({ ok: false });
  });
  it("enforces size limits", () => {
    const r = parseChatRequest({ mode: "plan", question: "x".repeat(4_001) }, AGENTS);
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining("too long") });
  });
  it("only lets review gates review, and keeps the orchestrator out of expert steps", () => {
    const answers = [{ agentId: "software-architect", text: "ok" }];
    expect(parseChatRequest({ mode: "review", agentId: "security-engineer", question: "q", answers }, AGENTS).ok).toBe(true);
    expect(parseChatRequest({ mode: "review", agentId: "bilingual-content-editor", question: "q", answers }, AGENTS).ok).toBe(false);
    expect(parseChatRequest({ mode: "expert", agentId: "orchestrator", question: "q", task: "t" }, AGENTS).ok).toBe(false);
  });
  it("rejects unknown modes", () => {
    expect(parseChatRequest({ mode: "deploy" }, AGENTS).ok).toBe(false);
  });
});

describe("plans", () => {
  const experts = AGENTS.filter((a) => a !== "orchestrator");
  it("builds a strict JSON schema limited to known experts", () => {
    const s = planSchema(experts);
    expect(s.additionalProperties).toBe(false);
    expect(s.properties.experts.items.properties.agentId.enum).toEqual(experts);
  });
  it("normalizes: drops unknown and duplicate experts, caps at 4, defaults the reviewer", () => {
    const p = normalizePlan(
      { summary: "s", reviewer: "nobody", experts: [{ agentId: "qa-engineer", task: "a" }, { agentId: "qa-engineer", task: "b" }, { agentId: "orchestrator", task: "c" }, { agentId: "x", task: "d" }, ...experts.map((agentId) => ({ agentId, task: "t" }))] },
      experts,
    );
    expect(p.experts.map((e) => e.agentId)).toEqual(["qa-engineer", "software-architect", "security-engineer", "bilingual-content-editor"]);
    expect(p.reviewer).toBe("qa-engineer");
  });
  it("falls back to one expert when the plan is unusable", () => {
    expect(normalizePlan(null, experts).experts).toHaveLength(1);
  });
  it("quotes expert answers as data in the review prompt", () => {
    const text = teamPrompt({ mode: "review", agentId: "qa-engineer", question: "Q?", answers: [{ agentId: "software-architect", text: "A." }] }, "");
    expect(text).toContain('<expert_answer agent="software-architect">');
  });
});
