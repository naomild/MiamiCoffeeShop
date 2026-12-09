---
name: netlify-blobs
description: "Use Netlify Blobs for MiamiCoffeeShop live state: stores and key design, strong vs eventual consistency, the date-keyed sold-out list, jobs, proposals, sessions and rate-limit counters."
user-invocable: false
---

# Netlify Blobs

Sources: `docs/03-architecture.md` §3.5, `docs/04-agent-console-and-security.md` §4.5–4.6.

## API
```ts
import { getStore } from "@netlify/blobs";
const store = getStore("availability");
await store.setJSON(key, value);
const v = await store.get(key, { type: "json", consistency: "strong" });
```
The default is **eventual** consistency. Use `consistency: "strong"` when you need read-after-write (sold-out toggles, rate-limit counters, job status, approve).

## Stores and keys
| Store | Key | Value |
|---|---|---|
| `availability` | `YYYY-MM-DD` (America/New_York) | `{ soldOut: [ids], updatedAt, updatedBy }`, which resets daily by design |
| `sessions` | session ID | `{ label, iat, exp }` (delete for logout) |
| `ratelimit` | `<endpoint>:<session or IP>:<window start>` | a count (fixed window) |
| `agent-chats` | conversation ID | message history (server-side only) |
| `agent-jobs` | job ID | `{ status, step, log[], result, startedAt, updatedAt }` |
| `proposals` | proposal ID | `{ files, baseCommitSha, diff, validation, agent, status, expiresAt }` |
| `fdc-cache` | `fdcId` | the FDC food JSON |
| `audit-log` | `YYYY-MM-DD/<ulid>` | an append-only event |

## Rules
- Validate data before writing (sold-out IDs must exist in the deployed `menu.json`).
- Never store secrets or plain passwords.
- Rate-limit counter: read (strong) → if over the limit, return 429 with `Retry-After` → otherwise write count+1. Small races are acceptable at our scale.

---
_Roster skill S19. Owner: `netlify-engineer`. Shared by: `software-architect`, `agent-console-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
