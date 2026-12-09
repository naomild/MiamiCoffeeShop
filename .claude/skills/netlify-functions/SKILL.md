---
name: netlify-functions
description: "Write Netlify Functions v2 in TypeScript for this project: Request/Response handlers, config (path, method, rateLimit), env vars, the 60 s sync and 15 min background limits, streaming, included_files."
user-invocable: false
---

# Netlify Functions (v2)

Sources: `docs/03-architecture.md` §3.2/§3.6, decision D4.

## Shape
```ts
import type { Config, Context } from "@netlify/functions";
export default async (req: Request, context: Context) => Response.json({ ok: true });
export const config: Config = { path: "/api/example", method: "POST" };
```
Read env vars with `Netlify.env.get("NAME")` (or `process.env.NAME`). Secrets are read only inside Functions. On the Free plan Netlify can't scope variables to Functions (scopes are Pro/Enterprise), so never read a secret in the build or in client code.

## Limits
- **Synchronous: 60 s** (not configurable). Keep chat turns short and stream them.
- **Background: 15 min.** The file is named `*-background.ts` (or uses `config.background`); the caller gets `202`; it can't stream and its return value is discarded. Write progress to Blobs.
- Streaming: return a `Response` with a `ReadableStream` body. Docs disagree on the limit (60 s vs 10 s), so test on the live deploy.

## Rate limits on the Free plan (D4)
Only **2 code-based `rateLimit` rules per project**: `/api/auth/login` and `/api/agents/chat`. All other limits use Blobs counters (see the netlify-blobs skill). Don't add a third `rateLimit` config.

## Conventions
- Every staff endpoint calls `requireStaff(req)` first, and every state change checks `Origin`.
- Sanitize upstream errors (Claude, GitHub, FDC) before returning them. Never echo headers or tokens.
- Bundle extra files with `[functions] included_files` in `netlify.toml` (`.claude/agents/*.md`, `.claude/skills/**/SKILL.md`, `schemas/menu.schema.json`).
- Test locally with `netlify dev`; unit-test handlers by calling them with `new Request(...)`.

---
_Roster skill S18. Owner: `netlify-engineer`. Shared by: `software-architect`, `security-engineer`, `agent-console-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
