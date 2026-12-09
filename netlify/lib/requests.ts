/**
 * Request validation and per-mode prompts for POST /api/agents/chat.
 * Pure functions (no SDK, no env) so they are unit-tested in tests/requests.test.ts.
 *
 * Team mode ("Ask the whole team") is driven by the browser in short steps, each its own request,
 * so every step finishes well inside Netlify's 60 s synchronous limit:
 *   plan (orchestrator, JSON) → expert × 2-4 (in parallel) → review (one review gate) → synthesize (orchestrator)
 */
export const LIMITS = {
  question: 4_000,
  message: 8_000,
  messages: 40,
  answer: 12_000,
  answers: 5,
  bodyBytes: 200_000,
} as const;

/** The review gates from CLAUDE.md: design/contracts, security, tests/accessibility. */
export const REVIEWERS = ["software-architect", "security-engineer", "qa-engineer"] as const;
export const ORCHESTRATOR = "orchestrator";

export type Msg = { role: "user" | "assistant"; content: string };
export type Answer = { agentId: string; text: string };
export type ChatRequest =
  | { mode: "chat"; agentId: string; messages: Msg[] }
  | { mode: "plan"; question: string }
  | { mode: "expert"; agentId: string; question: string; task: string }
  | { mode: "review"; agentId: string; question: string; answers: Answer[] }
  | { mode: "synthesize"; question: string; answers: Answer[]; review?: Answer };

export type Plan = { summary: string; experts: { agentId: string; task: string }[]; reviewer: string };

type Result<T> = { ok: true; value: T } | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

function str(v: unknown, max: number, field: string): string {
  if (typeof v !== "string" || !v.trim()) throw new Error(`${field} is required`);
  if (v.length > max) throw new Error(`${field} is too long (max ${max} characters)`);
  return v;
}

function agent(v: unknown, known: Set<string>, field = "agentId"): string {
  if (typeof v !== "string" || !known.has(v)) throw new Error(`${field} is not a known agent`);
  return v;
}

function answers(v: unknown, known: Set<string>): Answer[] {
  if (!Array.isArray(v) || v.length === 0 || v.length > LIMITS.answers) throw new Error(`answers must have 1-${LIMITS.answers} items`);
  return v.map((a, i) => ({ agentId: agent(a?.agentId, known, `answers[${i}].agentId`), text: str(a?.text, LIMITS.answer, `answers[${i}].text`) }));
}

export function parseChatRequest(body: unknown, knownAgents: Iterable<string>): Result<ChatRequest> {
  const known = new Set(knownAgents);
  if (!body || typeof body !== "object") return fail("JSON body required");
  const b = body as Record<string, unknown>;
  try {
    switch (b.mode ?? "chat") {
      case "chat": {
        const agentId = agent(b.agentId, known);
        const msgs = b.messages;
        if (!Array.isArray(msgs) || msgs.length === 0 || msgs.length > LIMITS.messages) throw new Error(`messages must have 1-${LIMITS.messages} items`);
        const messages = msgs.map((m, i): Msg => {
          const role = m?.role;
          if (role !== "user" && role !== "assistant") throw new Error(`messages[${i}].role must be user or assistant`);
          if (role !== (i % 2 === 0 ? "user" : "assistant")) throw new Error("messages must alternate, starting with user");
          return { role, content: str(m?.content, LIMITS.message, `messages[${i}].content`) };
        });
        if (messages.at(-1)!.role !== "user") throw new Error("the last message must be from the user");
        return { ok: true, value: { mode: "chat", agentId, messages } };
      }
      case "plan":
        return { ok: true, value: { mode: "plan", question: str(b.question, LIMITS.question, "question") } };
      case "expert": {
        const agentId = agent(b.agentId, known);
        if (agentId === ORCHESTRATOR) throw new Error("the orchestrator is not an expert step");
        return { ok: true, value: { mode: "expert", agentId, question: str(b.question, LIMITS.question, "question"), task: str(b.task, 1_000, "task") } };
      }
      case "review": {
        const agentId = agent(b.agentId, known);
        if (!(REVIEWERS as readonly string[]).includes(agentId)) throw new Error("agentId must be a review gate");
        return { ok: true, value: { mode: "review", agentId, question: str(b.question, LIMITS.question, "question"), answers: answers(b.answers, known) } };
      }
      case "synthesize": {
        const review = b.review == null ? undefined : { agentId: agent((b.review as Answer).agentId, known, "review.agentId"), text: str((b.review as Answer).text, LIMITS.answer, "review.text") };
        return { ok: true, value: { mode: "synthesize", question: str(b.question, LIMITS.question, "question"), answers: answers(b.answers, known), review } };
      }
      default:
        return fail("mode must be chat, plan, expert, review or synthesize");
    }
  } catch (e) {
    return fail((e as Error).message);
  }
}

/** JSON Schema for the orchestrator's plan (structured outputs). */
export function planSchema(expertIds: string[]) {
  return {
    type: "object",
    properties: {
      summary: { type: "string", description: "One sentence: how the team will tackle the question." },
      experts: {
        type: "array",
        description: "2 to 4 experts (1 for a narrow question), most relevant first.",
        items: {
          type: "object",
          properties: {
            agentId: { type: "string", enum: expertIds },
            task: { type: "string", description: "What this expert should answer, in one or two sentences." },
          },
          required: ["agentId", "task"],
          additionalProperties: false,
        },
      },
      reviewer: { type: "string", enum: [...REVIEWERS], description: "The review gate that should stress-test the answers." },
    },
    required: ["summary", "experts", "reviewer"],
    additionalProperties: false,
  };
}

/** Defensive clean-up of the model's plan: known experts only, no duplicates, at most 4. */
export function normalizePlan(raw: unknown, expertIds: string[]): Plan {
  const r = (raw ?? {}) as Partial<Plan>;
  const allowed = new Set(expertIds);
  const seen = new Set<string>();
  const experts = (Array.isArray(r.experts) ? r.experts : [])
    .filter((e) => e && allowed.has(e.agentId) && !seen.has(e.agentId) && seen.add(e.agentId))
    .slice(0, 4)
    .map((e) => ({ agentId: e.agentId, task: String(e.task ?? "").slice(0, 1_000) || "Answer from your role." }));
  if (experts.length === 0) experts.push({ agentId: "software-architect", task: "Answer the question from the architecture point of view." });
  const reviewer = (REVIEWERS as readonly string[]).includes(String(r.reviewer)) ? String(r.reviewer) : "qa-engineer";
  return { summary: String(r.summary ?? "").slice(0, 500), experts, reviewer };
}

const quote = (a: Answer) => `<expert_answer agent="${a.agentId}">\n${a.text}\n</expert_answer>`;

/** The user turn for each team step. Volatile text lives here, after the cached system prompt. */
export function teamPrompt(req: Exclude<ChatRequest, { mode: "chat" }>, roster: string): string {
  switch (req.mode) {
    case "plan":
      return `A staff member asked the whole team the question below. Plan the team answer.
Pick the experts who should answer (2 to 4; just 1 if the question is narrow), give each a focused task,
and pick the review gate that should stress-test their answers (software-architect for design and data
contracts, security-engineer for auth/tokens/Functions/agent tools, qa-engineer for tests, accessibility
and anything customer-facing). Don't pick yourself as an expert.

The team:
${roster}

<question>
${req.question}
</question>`;
    case "expert":
      return `The orchestrator is building a team answer and asked you for your part.

<question>
${req.question}
</question>

Your task: ${req.task}

Answer from your role only, in at most about 250 words. Be concrete (files, rules, numbers, docs sections).
If part of it belongs to another expert, end with a line "Handoff:" naming who and what they need.`;
    case "review":
      return `You are the review gate for this team answer. Stress-test the experts' answers below.

<question>
${req.question}
</question>

${req.answers.map(quote).join("\n\n")}

List what is wrong, risky, missing, or in conflict with docs/decisions.md, each with a severity
(blocker, major, minor) and a fix. If the answers are sound, say so. At most about 200 words.`;
    case "synthesize":
      return `Combine the team's work into one answer for the staff member.

<question>
${req.question}
</question>

${req.answers.map(quote).join("\n\n")}
${req.review ? `\n<review agent="${req.review.agentId}">\n${req.review.text}\n</review>\n` : ""}
Write the final answer with these sections:
**Answer**: the recommendation, in plain words.
**Risks**: what could go wrong, including the reviewer's blockers.
**Next steps**: numbered, each with its owner agent in parentheses.
**Open questions**: anything docs/decisions.md doesn't settle.
Point out where experts disagreed and which view you chose. At most about 400 words.`;
  }
}
