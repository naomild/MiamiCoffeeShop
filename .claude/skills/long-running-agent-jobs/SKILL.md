---
name: long-running-agent-jobs
description: "Run long Agent Console jobs within Netlify limits: background functions (15 min) running the tool-use loop, checkpoints and progress in Blobs, polling UI, task budgets, timeouts and failure handling."
user-invocable: false
---

# Long-running agent jobs

Source: `docs/04-agent-console-and-security.md` §4.6.

## When to use a job
Use a job for anything that may exceed about 45 s: multi-step tool use, several files, or nutrition estimates for many recipes. Chat stays synchronous.

## Flow
1. `POST /api/agents/jobs` (staff, Blobs rate limit: 5/hour, at most 2 running) → write `agent-jobs/<id>` `{ status: "queued" }` → invoke `agent-job-background` with an internal HMAC header → return `{ jobId }`.
2. The background function (15 min) runs the Messages API tool loop. Each turn uses `stream(...).finalMessage()`. After each turn, write `{ status: "running", step, log[] }` (short, human-readable lines).
3. Stop at the **budget**: max turns (for example 20), max tokens, and max dollars. Record why it stopped.
4. Result: one or more **proposals** (never direct commits) and `{ status: "done" }`.
5. The UI polls `GET /api/agents/jobs/:id` every 2–3 s with strong reads and shows the log and the proposals.

## Over 15 minutes
Chain the steps: save a checkpoint (messages so far, step) to Blobs, re-invoke the background function, and cap the total chain length.

## Failures
Record errors on the job record. If `updatedAt` is older than 16 minutes, report `failed: timed out`. The SDK retries transient 429/5xx itself (2 retries by default), so don't add your own retry loop on top. Never lose a partial result: save it before failing.

---
_Roster skill S22. Owner: `agent-console-engineer`. Shared by: `software-architect`, `netlify-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
