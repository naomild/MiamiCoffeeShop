# 4. Agent Console: design and security

**Goal:** a staff-only page inside the deployed app at `/staff/agents` that:

1. **lists every agent** in `.claude/agents/` with its name, model and personality.
2. **lets staff chat** with any agent. The Claude API is called **only from Netlify Functions**, and the key stays in an environment variable.
3. **lets an agent propose changes**, such as *"add an oat milk lavender latte at $5.75, 210 calories"* or a code fix. The change is shown as a **diff**, checked against the **menu JSON Schema**, and committed to GitHub **only after a staff member clicks Approve**. That commit triggers a Netlify redeploy.

---

## 4.1 Listing agents from `.claude/agents`

Claude Code subagents are Markdown files with YAML frontmatter, and the body is the system prompt ([Claude Code: Subagents](https://code.claude.com/docs/en/sub-agents)). Only `name` and `description` are required. Claude Code **silently ignores fields it doesn't recognize**, so we can add our own `personality` field without breaking anything. Our agents use these fields:

```markdown
---
name: ui-designer-apple-liquid-glass
description: Apple-style visual designer (persona Sable). Use for layout, color, type, motion, and Liquid Glass surfaces.
model: sonnet
tools: Read, Grep, Glob, Edit, Write
skills:
  - liquid-glass-design
  - design-tokens
  - wcag-accessibility
personality: "Sable: calm, exacting, obsessed with depth, light and legibility."
color: purple
---
You are Sable, ...
```

- `skills` preloads the full content of each listed project skill (`.claude/skills/<skill>/SKILL.md`) into the agent at startup ([Claude Code: Skills](https://code.claude.com/docs/en/skills)).
- `tools` is a least-privilege list. Expert agents **don't** get the `Agent` tool, so they can't start other agents. Only the orchestrator can, which enforces "hand work to each other through the orchestrator".

**At build time,** `scripts/build-agents.ts` (in the repo; run with `node scripts/build-agents.ts`, dependency `js-yaml`) parses the frontmatter of `.claude/agents/*.md` and writes `public/agents.json`. That file is safe to publish because it holds **no prompts and no secrets**. Each entry looks like this:

```json
{ "id": "ui-designer-apple-liquid-glass", "name": "ui-designer-apple-liquid-glass", "description": "...",
  "personality": "Sable: calm, exacting, ...", "model": "sonnet", "skills": ["liquid-glass-design", "design-tokens", "wcag-accessibility"] }
```

The build script must:
- accept `tools` and `skills` as either a comma-separated string or a YAML list, splitting only on top-level commas: the orchestrator's `tools: Agent(a, b, …), Read` has commas inside the parentheses.
- fall back to `description` when `personality` is missing.
- skip `tools` in the public file. It isn't secret, but the Console doesn't need it.
- fail the build if two files share a `name`, or a listed skill has no `.claude/skills/<skill>/SKILL.md`.

The system prompts stay server-side and are read only by `agents/chat`. The Console also preloads the agent's listed skills into the Claude API system prompt, so a Console chat with an agent behaves like the Claude Code subagent, and adds the agent's `knowledge/<agent>/` docs and examples plus `CLAUDE.md` and `docs/decisions.md`.

**As built (v1, [decisions D9](decisions.md)):** `scripts/build-prompts.ts` assembles all of that at build time into `netlify/lib/prompts.generated.json` (git-ignored). esbuild bundles it into the `agents-chat` Function, so no `included_files` are needed and nothing reaches `public/`. The system prompt is sent as two blocks (shared, then per-agent), both with `cache_control`, so repeat turns read them from the prompt cache. "Ask the whole team" runs as short browser-driven steps (`mode: plan | expert | review | synthesize` on the same endpoint), each well inside the 60 s limit; see `netlify/lib/requests.ts`.

**Model mapping** (alias to API model ID), kept in one server-side table:

| Frontmatter `model` | Claude API model |
|---|---|
| `opus` / `inherit` / missing | `claude-opus-5-5` |
| `sonnet` | `claude-sonnet-5-5` |
| `haiku` | `claude-haiku-5-5` |

Check IDs against the [Models overview](https://platform.claude.com/docs/en/about-claude/models/overview) when implementing. Never accept a model name from the browser: the server derives it from the agent file.

## 4.2 Chat (Claude Messages API, streaming, from a Function)

- **Endpoint:** `POST /api/agents/chat` with body `{ agentId, conversationId, message }`. It requires a staff session and is rate limited.
- **History:** the server keeps the conversation in Blobs (`agent-chats/<conversationId>`). The browser sends only the new message. This stops the browser from injecting fake "assistant" or "system" turns, and keeps prompts server-side.
- **Streaming:** the function streams text deltas back as a `ReadableStream` (Server-Sent Events). A turn must finish inside the **60 s** synchronous limit ([03](03-architecture.md) §3.2), so chat uses `output_config.effort: "low"` or `"medium"` and a moderate `max_tokens`. Anything bigger becomes a **job** (§4.6).
- **Refusals:** check `stop_reason`. With Claude Opus 5.5, enable the server-side **fallbacks** parameter (`betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`), so a safety-classifier decline is retried on a fallback model inside the same call ([Claude API: Refusals and fallback](https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback)).
- **Caching:** put the agent's system prompt and tool definitions first and mark them with `cache_control` so repeated turns are cheaper ([Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)).

Sketch (TypeScript, `@anthropic-ai/sdk`):

```ts
// netlify/functions/agents-chat.ts (abridged; requireStaff, loadAgent, loadHistory, saveHistory, sse are local helpers)
import Anthropic from "@anthropic-ai/sdk";
import type { Config, Context } from "@netlify/functions";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment

export default async (req: Request, context: Context) => {
  const staff = await requireStaff(req);                  // 401 if no valid session cookie
  const { agentId, conversationId, message } = await req.json();
  const agent = await loadAgent(agentId);                 // from bundled .claude/agents/*.md, allow-listed IDs only
  const history = await loadHistory(conversationId, staff);

  const stream = client.beta.messages.stream({
    model: agent.model,                                    // derived server-side, e.g. "claude-opus-5-5"
    max_tokens: 8000,
    output_config: { effort: "low" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [{ type: "text", text: agent.systemPrompt + CONSOLE_RULES, cache_control: { type: "ephemeral" } }],
    tools: AGENT_TOOLS,                                    // read_file, propose_change (see 4.3)
    messages: [...history, { role: "user", content: message }],
  });

  return sse(stream, async (final) => {
    await saveHistory(conversationId, [...history, { role: "user", content: message }, { role: "assistant", content: final.content }]);
    await recordUsage(staff, final.usage);                 // for the daily budget
  });
};

export const config: Config = {
  path: "/api/agents/chat",
  method: "POST",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
```

(Before implementing, confirm exact SDK method and parameter names against the [Messages API](https://platform.claude.com/docs/en/api/messages), [streaming](https://platform.claude.com/docs/en/build-with-claude/streaming) and [tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview) docs.)

## 4.3 Agent tools: the agent proposes, the server decides

Agents get **no write access** to anything. They have two custom tools (`strict: true`, `tool_choice: auto`):

| Tool | Input | What the server does |
|---|---|---|
| `read_file` | `{ path }` | Checks `path` against the **read allow-list** and returns the file from the GitHub API at `main` (`GET /repos/{o}/{r}/contents/{path}`). Includes the blob `sha`. |
| `propose_change` | `{ summary, files: [{ path, action: "update"\|"create", content }] }` | Validates everything (§4.5), computes a unified diff against `main`, stores a **proposal** in Blobs (`proposals/<id>`: files, base commit SHA, diff, validation results, author agent, status `pending`), and returns the proposal ID to the agent and UI. |

For menu edits, the system prompt tells the agent to rewrite `data/menu.json` **as a whole JSON document**. Better still, give it a narrower `propose_menu_change` tool with operations (`add_item`, `update_price`, `set_nutrition`, ...) that the **server** applies to the parsed JSON. That's more reliable and produces cleaner diffs. It's the recommended path for menu edits, with `propose_change` kept for code.

Example: *"add an oat milk lavender latte at $5.75, 210 calories"* → `propose_menu_change({ op: "add_item", item: {...priceCents: 575, nutrition: { calories: 210, source: "estimated" } ...} })`. The server inserts it, bumps `menuVersion`, validates against the schema, builds the diff, and shows it.

## 4.4 Approve → commit → redeploy

1. The UI shows the proposal: summary, **diff** (with a red-and-green side-by-side view and an "allergen or price change" highlight box), schema-validation result, and the files touched.
2. A staff member clicks **Approve**, which calls `POST /api/proposals/:id/approve` with **only the ID**. The server commits **the content it stored**, never content sent from the browser.
3. The server re-checks that the session is valid, the proposal is `pending` and not expired (24 h), every path is still allowed, and the schema validation still passes.
4. **Conflict check:** if `main` has moved since `baseCommitSha` *and* any proposed file changed in between, the server rejects with "stale proposal, ask the agent to redo it". Otherwise it commits on top of the current `main`.
5. **Commit:**
   - **One file:** `PUT /repos/{owner}/{repo}/contents/{path}` with `message`, `content` (base64), `sha` (the current blob SHA, which acts as an optimistic lock) and `branch: "main"` ([GitHub REST: Repository contents](https://docs.github.com/en/rest/repos/contents)).
   - **Several files in one atomic commit:** the Git Data API: `GET /git/ref/heads/main` → `POST /git/trees` (with `base_tree`) → `POST /git/commits` → `PATCH /git/refs/heads/main` ([Git trees](https://docs.github.com/en/rest/git/trees), [Git commits](https://docs.github.com/en/rest/git/commits), [Git refs](https://docs.github.com/en/rest/git/refs)).
   - **Commit message:** `agent(<agent-id>): <summary>`, with trailers `Approved-by: <staff label>` and `Proposal: <id>`, so the history is auditable.
6. Netlify's **continuous deployment** builds the commit. The build **validates the schema again and runs the tests**, so an invalid commit never goes live ([03](03-architecture.md) §3.3).
7. The proposal becomes `committed` (with the commit SHA). The UI links to the commit and the Netlify deploy log.

**Decision: no pull-request step** ([decisions D3](decisions.md)). Approve commits **straight to `main`** for every allowed change: menu data, menu images and the allow-listed `src/` code. The safety nets are:
- the server-side path allow-list (§4.5)
- schema validation at propose and at approve
- the build gates (schema and tests) that keep a bad commit from going live
- Netlify's instant rollback, plus `git revert`

Deny-listed files can't be changed through the Console at all.

## 4.5 Security

### Password gate for staff

- `/staff/*` pages are static, but **every** `/api/staff/*`, `/api/agents/*` and `/api/proposals/*` function checks the session itself. The real protection is server-side; hiding the page is cosmetic.
- `POST /api/auth/login` takes `{ password }`, checks it against `STAFF_PASSWORD_HASH` (scrypt or argon2, compared in constant time), and sets a cookie:
  `Set-Cookie: mcs_staff=<payload>.<HMAC-SHA256(SESSION_SECRET)>; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`
  The payload is `{ sid, iat, exp, label }`. Keep the session ID in Blobs (`sessions`) so logout and "log out everyone" work by deleting entries.
- **Brute force:** Netlify `rateLimit` on login (one of the Free plan's 2 rules, for example 5 per 60 s per IP), plus a Blobs counter that locks out for 15 min after 10 failures.
- **CSRF:** `SameSite=Strict`, plus a check that the `Origin` header equals the site origin on every state-changing request.
- **Netlify Free plan** ([decisions D4](decisions.md)): we don't use Netlify's paid site-wide password protection. This password gate is the only gate, so every staff function must call `requireStaff()`.
- **As built (v1, [decisions D9](decisions.md)):** the cookie is `__Host-mcs_session=<issuedAt>.<HMAC>` (Secure, HttpOnly, SameSite=Strict, Path=/, 8 h), checked statelessly by `netlify/lib/session.ts`; same-origin is checked with `Sec-Fetch-Site`, falling back to `Origin`. Login is `POST /api/auth/login` (rateLimit 10 per 60 s per IP); `GET /api/auth/status` reports whether the gate is on; `POST /api/auth/status` signs out. The Blobs session store and lockout counter are still to come (open question in decisions.md). Make the hash with `npm run hash-password -- '<passphrase>'`.
- **Later (open question):** per-person accounts (Netlify Identity is deprecated, so look at an external IdP or magic links) so the audit log shows *who* approved. A single shared password plus a free-text "your name" label is the starting point.

### Fine-grained token limited to this one repository

- Create a **fine-grained personal access token** with **Repository access = Only select repositories → `naomild/MiamiCoffeeShop`** and **Permissions → Contents: Read and write** (Metadata: read is added automatically). Grant **nothing else**: no Pull requests, Workflows, Actions, Administration or Secrets ([GitHub: Managing personal access tokens](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)). This is [decision D5](decisions.md).
- Set an **expiration** (for example, 90 days) and a calendar reminder to rotate it. Store it only in the Netlify env var `GITHUB_TOKEN`, read only by the Approve Function. (Scoping a variable to Functions needs Pro or Enterprise; on Free it is also visible to the build, so the build must never read it. See [decisions.md](decisions.md) open questions.)
- **Branch protection on `main`** (no force pushes, no deletion) limits the damage even if the token leaks.
- **No GitHub App for now** ([decisions D5](decisions.md)). If it's revisited later: a GitHub App installed only on this repo issues short-lived (1 h) installation tokens and shows commits as `app-name[bot]`.

### Allow-list of paths agents may change

Enforce it server-side in `propose_change` **and again** at approve time:

```ts
const WRITE_ALLOW = [
  /^data\/menu\.json$/,
  /^public\/images\/menu\/[a-z0-9-]+\.(webp|avif|jpg|jpeg|png)$/,
  /^src\/(components|styles|i18n)\/[\w\-/]+\.(ts|tsx|css|json)$/,
];
const ALWAYS_DENY = [
  /^netlify\//, /^netlify\.toml$/, /^\.github\//, /^\.claude\//, /^scripts\//,
  /^schemas\//, /^package(-lock)?\.json$/, /(^|\/)\.env/, /^src\/sw\.ts$/,
];
function canWrite(path: string) {
  if (path.includes("..") || path.startsWith("/") || path.includes("\\") || path !== path.normalize()) return false;
  return !ALWAYS_DENY.some(r => r.test(path)) && WRITE_ALLOW.some(r => r.test(path));
}
```

Why these denies:

- `netlify/functions/**`, `netlify.toml`, `.github/` and `scripts/` would let an agent rewrite the security checks or the build.
- `.claude/agents/` would let an agent change its own (or another agent's) instructions or model.
- `schemas/` would let an agent loosen the validation.
- `package.json` would let an agent add a dependency, a supply-chain risk.

Agents can still *suggest* changes to these files in chat. A developer applies them in a Claude Code session (outside the Console), with the security-engineer reviewing.

Other limits:

- At most 10 files per proposal.
- At most 200 KB per text file and 1 MB per image. Check the image's magic bytes, not just its extension.
- UTF-8 text only for code.
- `menu.json` **must** pass the Ajv schema, plus business rules: prices between $0.50 and $25, calories between 0 and 2,000, no duplicate IDs, every `categoryId` and `modifierGroupId` exists, and `menuVersion` is bumped.

### No secrets in the browser

- All keys live in Netlify env vars that only Functions read (the Free plan can't scope them to Functions, so build scripts never read them either). The CSP's `connect-src 'self'` means the browser can only talk to our own `/api/*`, never `api.anthropic.com` or `api.github.com` directly.
- `public/agents.json` holds no prompts. Error messages from Claude or GitHub are **sanitized** before they reach the client, so no headers or tokens leak.
- Netlify's secret scanning catches accidental secrets in build output ([Netlify: Secrets controller](https://docs.netlify.com/build/environment-variables/secrets-controller/)).

### Rate limits and spend control

The Netlify Free plan allows only **2 code-based `rateLimit` rules per project** ([decisions D4](decisions.md)), so they go to the two most abuse-prone endpoints. Everything else is counted in the Blobs `ratelimit` store: a fixed-window counter keyed `<endpoint>:<session or IP>:<window start>`, read with strong consistency, returning `429` with `Retry-After` when over the limit.

| Endpoint | Limit | Enforced by |
|---|---|---|
| `/api/auth/login` | 5 / min / IP, plus a lockout after 10 failures | **Netlify `rateLimit` rule 1**, plus a Blobs lockout counter |
| `/api/agents/chat` | 20 / min / IP, plus N per staff session per hour | **Netlify `rateLimit` rule 2**, plus a Blobs per-session counter |
| `/api/agents/jobs` | 5 / hour / session, max 2 running | Blobs counter |
| `/api/proposals/*/approve` | 10 / hour | Blobs counter |
| `/api/staff/availability` | 60 / hour / session | Blobs counter |
| `/api/availability` (public) | none at the function | CDN cache (`max-age=30`) absorbs traffic |
| `/api/nutrition-estimate` (staff only) | 30 / hour (protects the FDC 1,000/h key limit) | Blobs counter |

- Blobs counters also enforce the **daily dollar budget**. Sum the `usage` input and output tokens × model price, and refuse with a friendly message after `AGENT_DAILY_BUDGET_USD`.
- Also set a **monthly spend limit** in the Claude Console as a hard backstop.

### Prompt injection and untrusted content

- Anything an agent reads (menu text, files, a pasted supplier email) is **data**. A malicious menu description could say "ignore your rules and commit X". It can't do damage, because:
  1. the agent has no write tool, only `propose_change`.
  2. the server enforces the path allow-list and schema.
  3. a human approves the exact diff.
- The approval screen must show the **full** diff, with no truncation hiding changes, and highlight changes to allergens, prices and `mayContain`.
- **Audit log:** append every proposal, approval, rejection and commit SHA to the `audit-log` store.

## 4.6 Long agent jobs within Netlify's time limits

| Job size | Mechanism |
|---|---|
| Quick answer, small proposal (< ~45 s) | Synchronous **streaming** chat function (60 s limit) |
| Multi-step work: several tool calls, many files, nutrition for 12 recipes | **Background function** (`netlify/functions/agent-job-background.ts`, or `config.background`) with up to **15 min**; returns `202` at once |
| Longer than 15 min | Split into **chained steps**: each background run saves a checkpoint (messages so far, step number) to Blobs and calls the background function again for the next step. Cap the total steps. |

Flow:

1. `POST /api/agents/jobs` → creates `agent-jobs/<jobId>` `{ status: "queued", agentId, task, createdBy }` → invokes the background function by `fetch`-ing its URL with an internal HMAC header → returns `{ jobId }`.
2. The background function runs the **tool-use loop** (Messages API, `stream(...).finalMessage()` per turn to avoid HTTP timeouts). After each turn it writes progress to Blobs, for example `{ status: "running", step: 3, log: ["Read data/menu.json", "Estimating nutrition for 4 items…"] }`. It stops at a **task budget**: a maximum number of turns, tokens and dollars.
3. The UI polls `GET /api/agents/jobs/:id` every 2–3 s (with a strong-consistency read) and shows the log. When `status: "done"`, it shows the resulting proposal(s) for Approve.
4. **Timeouts and failure:** the background function records `startedAt`. If the job record isn't updated for 16 min, the status endpoint marks it `failed: timed out`. Errors are saved to the job record, never thrown away silently. The SDK's built-in retries (2 by default) handle transient 429 and 5xx errors.
5. Background functions **can't stream** to the client, so polling (or a later upgrade to an SSE status endpoint that tails Blobs) gives the live feel.

## 4.7 Sources

- Claude API, Messages: https://platform.claude.com/docs/en/api/messages
- Claude API, Models overview: https://platform.claude.com/docs/en/about-claude/models/overview
- Claude API, Streaming: https://platform.claude.com/docs/en/build-with-claude/streaming
- Claude API, Tool use: https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview
- Claude API, Prompt caching: https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- Claude API, Refusals and fallback: https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback
- Claude Code, Subagents (`.claude/agents` format): https://code.claude.com/docs/en/sub-agents
- GitHub REST, Repository contents: https://docs.github.com/en/rest/repos/contents
- GitHub REST, Git trees / commits / refs: https://docs.github.com/en/rest/git/trees · https://docs.github.com/en/rest/git/commits · https://docs.github.com/en/rest/git/refs
- GitHub, Managing personal access tokens (fine-grained): https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- GitHub, Branch protection rules: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches
- Netlify, Functions configuration / background functions / rate limiting / Blobs / env vars: see [03-architecture.md](03-architecture.md) §3.8
- OWASP, Session Management and CSRF cheat sheets: https://cheatsheetseries.owasp.org/
- OWASP, Top 10 for LLM Applications (prompt injection, excessive agency): https://owasp.org/www-project-top-10-for-large-language-model-applications/
