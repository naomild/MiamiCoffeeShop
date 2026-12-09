# 3. Architecture: static Netlify site + Netlify Functions

**Decision (from the project lead):** MiamiCoffeeShop is a PWA on Netlify, with a **static front end** and **Netlify Functions** for the Claude and GitHub calls. There are **no other servers**. State that must change without a redeploy (sold-out flags, agent jobs, rate-limit counters, proposals) lives in **Netlify Blobs**.

---

## 3.1 Overview

```
                      ┌────────────── GitHub repo (main) ───────────────┐
                      │ data/menu.json  public/images/menu/*  src/*     │
                      │ netlify/functions/*  .claude/agents/*.md        │
                      └──────────────┬──────────────────────▲───────────┘
                       push to main  │                      │ commit (after Approve)
                      triggers build │                      │ fine-grained PAT, 1 repo
                                     ▼                      │
┌───────────────────── Netlify ─────────────────────────────┴──────────────┐
│ Build: validate menu.json (Ajv) → build static site (Vite) → SW (Workbox) │
│        → parse .claude/agents/*.md → agents.json (no secrets)             │
│                                                                          │
│ CDN (static):  /  /data/menu.json  /sw.js  /manifest.webmanifest         │
│ Image CDN:     /.netlify/images?url=/images/menu/x.webp&w=600&fm=avif    │
│                                                                          │
│ Functions (server-side, env vars):                                       │
│   GET  /api/availability          ← Blobs "availability" (public, cached) │
│   POST /api/staff/availability    → Blobs (staff only)                    │
│   POST /api/auth/login|logout     → signed HttpOnly cookie                │
│   POST /api/nutrition-estimate    → USDA FDC (FDC_API_KEY)                │
│   POST /api/agents/chat           → Claude Messages API (stream)          │
│   POST /api/agents/jobs           → enqueue → agent-job-background (15m)  │
│   GET  /api/agents/jobs/:id       ← Blobs "agent-jobs"                    │
│   POST /api/proposals/:id/approve → GitHub API commit                     │
│                                                                          │
│ Blobs stores: availability · agent-jobs · proposals · ratelimit ·         │
│               sessions · fdc-cache · audit-log                            │
└──────────────────────────────────────────────────────────────────────────┘
          ▲  customers: static menu + /api/availability (public)
          ▲  staff: /staff/* (password gate) → Agent Console
```

**Stack recommendation:**

- **Front end:** Vite with vanilla TypeScript or a light framework (Preact/Lit). Keep it small, because the menu must load fast on café Wi-Fi.
- **Functions:** TypeScript on Netlify Functions v2 (`export default async (req: Request, context: Context) => Response`, plus `export const config` for `path`, `rateLimit` and so on).
- **Tooling:** `@anthropic-ai/sdk`, `@netlify/blobs`, `ajv` + `ajv-formats`, and `workbox-build` (or a hand-written SW).

## 3.2 Netlify limits that shape the design

| Limit | Value | Source |
|---|---|---|
| Synchronous function execution | **60 s**, not configurable | [Netlify: Functions configuration](https://docs.netlify.com/build/functions/configuration/) |
| Background function execution | **15 min**; the caller gets an immediate `202` and the return value is discarded | [Netlify: Background functions](https://docs.netlify.com/build/functions/background-functions/), [Functions API](https://docs.netlify.com/build/functions/api/) |
| Streaming responses | Supported (`ReadableStream` body). Recent docs give a 60 s execution limit and 20 MB response limit, older pages say 10 s, so **test on the live deploy** | [Functions API](https://docs.netlify.com/build/functions/api/), [Lambda compatibility](https://docs.netlify.com/build/functions/lambda-compatibility/) |
| Background functions can't stream | They return nothing to the client | [Background functions](https://docs.netlify.com/build/functions/background-functions/) |
| Rate limiting | `config.rateLimit` (`windowLimit`, `windowSize`, `aggregateBy: ["ip","domain"]`). **The Free plan allows 2 code-based rules per project** (Pro: 5). We're on Free ([decisions D4](decisions.md)), so the 2 rules go to login and agent chat, and everything else uses Blobs counters. | [Netlify: Rate limiting](https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/) |
| Blobs | Key/value store usable from Functions, Edge Functions and build plugins; `get(key, { consistency, type })`; default **eventual** consistency, with `consistency: "strong"` when you need read-after-write | [Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/) |

Consequences:

- A **chat turn** with an agent must finish in 60 s, so stream it and keep `max_tokens` and effort modest.
- **Long agent jobs** (multi-file changes, nutrition estimates for a dozen recipes) run in a **background function** and write progress to Blobs. The browser polls for status ([04](04-agent-console-and-security.md) §4.6).

## 3.3 How a menu change reaches customers

```
Staff edits (Agent Console proposal, or a developer's commit from a Claude Code session)
   → Approve → GitHub commit to main (data/menu.json, menuVersion bumped)
   → Netlify continuous deployment builds the commit
        1. npm ci
        2. npm run validate:menu   (Ajv strict against schemas/menu.schema.json; FAILS BUILD if invalid)
        3. npm run test            (unit tests: price/calorie/allergen math)
        4. npm run build           (Vite; copies menu.json to /data/; generates SW precache manifest)
        5. npm run build:agents    (parse .claude/agents/*.md frontmatter → public agents.json)
   → atomic deploy → CDN serves new files; old deploy kept for instant rollback
   → customers' SW sees new sw.js / menuVersion → "Menu updated" toast
```

- A failed build **never goes live**: Netlify keeps serving the previous deploy. This makes schema validation in the build the last safety net, even if someone edits `menu.json` directly on GitHub.
- **Rollback:** "Publish deploy" on an earlier deploy in the Netlify UI is instant. Also `git revert` the commit so the repo matches.
- **No pull-request step** ([decisions D3](decisions.md)): an approved Agent Console proposal is committed straight to `main`, for menu data and allowed `src/` code alike. The schema and test gates in the build command are therefore the safety net, along with Netlify's instant rollback.

`netlify.toml` sketch:

```toml
[build]
  command = "npm run validate:menu && npm test && npm run build && npm run build:agents"
  publish = "dist"

[functions]
  directory = "netlify/functions"
  node_bundler = "esbuild"
  included_files = [".claude/agents/*.md", ".claude/skills/**/SKILL.md", "schemas/menu.schema.json"]

[[headers]]
  for = "/sw.js"
  [headers.values]
    Cache-Control = "no-cache"
[[headers]]
  for = "/data/menu.json"
  [headers.values]
    Cache-Control = "no-cache"
[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
[[headers]]
  for = "/*"
  [headers.values]
    Content-Security-Policy = "default-src 'self'; img-src 'self' data:; connect-src 'self'; script-src 'self'; style-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
    Referrer-Policy = "strict-origin-when-cross-origin"
    X-Content-Type-Options = "nosniff"
    Permissions-Policy = "camera=(), microphone=(), geolocation=()"
```

## 3.4 Images

- Store originals in the repo under `public/images/menu/<item-id>.webp`, sized about 1600 px on the long side. Keep each under about 500 KB to keep the repo lean.
- Serve them through the **Netlify Image CDN**: `/.netlify/images?url=/images/menu/cafecito.webp&w=600&fm=avif&q=70`. Use `<img srcset>` with 300/600/900 widths and `sizes="(max-width: 600px) 100vw, 33vw"`. Set the `width` and `height` attributes from `menu.json` to avoid layout shift, use `loading="lazy"` below the fold, and `fetchpriority="high"` for the first card ([Netlify: Image CDN](https://docs.netlify.com/build/image-cdn/overview/)).
- The service worker caches transformed images cache-first ([02](02-pwa-installability-and-offline.md)).
- Agents may only add or replace images under `public/images/menu/` (allow-list), with a max size and allowed types checked server-side ([04](04-agent-console-and-security.md)).

## 3.5 "Sold out today" without a redeploy

A redeploy takes a minute or two and creates a commit per toggle, which is wrong for something a barista flips at 7 a.m. Use **Netlify Blobs** instead:

- **Store:** `availability`, key `YYYY-MM-DD` in `America/New_York`. The value is `{ "soldOut": ["pastelito-guayaba"], "updatedAt": "...", "updatedBy": "staff" }`.
  - A **date key** means everything resets automatically the next day, with no cron job.
- **Write:** `POST /api/staff/availability` (staff session required; rate limited). It validates that every ID exists in the deployed `menu.json`, then calls `store.setJSON(today, value)`.
- **Read:** `GET /api/availability` (public) reads with `consistency: "strong"`, so a barista sees their own change immediately. It returns `Cache-Control: public, max-age=30`, so the CDN absorbs traffic and customers see changes within about 30 s. (Use `Netlify-CDN-Cache-Control` for CDN-only caching if needed.)
- **Client:** merges `menu.json` (build-time `availability.status` + seasonal dates) with the Blobs override. Final status = `hidden` if hidden in JSON, else `sold-out` if sold out in JSON **or** in today's list, else available within its season and day.
- **Staff UI:** `/staff/availability`, a big-touch-target list of today's items with toggles, in both languages.

```ts
// netlify/functions/availability.ts (public read)
import { getStore } from "@netlify/blobs";
import type { Config } from "@netlify/functions";

export default async () => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  const store = getStore("availability");
  const data = (await store.get(today, { type: "json", consistency: "strong" })) ?? { soldOut: [] };
  return Response.json(data, { headers: { "Cache-Control": "public, max-age=30" } });
};

export const config: Config = {
  path: "/api/availability",
  // No rateLimit here: the Free plan's 2 rules go to login and agent chat (decisions D4).
  // The 30 s CDN cache absorbs customer traffic.
};
```

## 3.6 Environment variables

All variables are set in the Netlify UI, read **only inside Functions**, and **never** prefixed `VITE_` or otherwise put into the bundle. **Free-plan caveat:** variable scopes (Builds / Functions / Runtime) are a Pro/Enterprise feature, so on our plan every variable is also visible to the build. Build scripts must never read secrets, and CI greps `dist/` for secret patterns (open question in [decisions.md](decisions.md)) ([Netlify: Environment variables](https://docs.netlify.com/build/environment-variables/overview/)):

| Variable | Used by | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | agents/chat, agent-job-background | The SDK's `new Anthropic()` reads it automatically. Set a monthly spend limit in the Claude Console. |
| `GITHUB_TOKEN` | proposals/approve | Fine-grained PAT: this one repo, Contents read/write, with an expiry ([04](04-agent-console-and-security.md) §4.4) |
| `GITHUB_REPO` | proposals/approve | `naomild/MiamiCoffeeShop` |
| `FDC_API_KEY` | nutrition-estimate (staff only) | USDA FoodData Central. Never called for customers ([decisions D2](decisions.md)). |
| `STAFF_PASSWORD_HASH` | auth/login | scrypt or argon2 hash, **not** the plain password |
| `SESSION_SECRET` | all staff functions | 32+ random bytes, for HMAC-signing session cookies |
| `AGENT_DAILY_BUDGET_USD` | agents/* | Soft cap enforced by counting usage in Blobs |

Functions read them with `Netlify.env.get("NAME")` (Functions v2) or `process.env.NAME`.

## 3.7 Repository layout (target)

```
/.claude/agents/*.md          agent definitions (name, model, personality, tools)
/data/menu.json               single source of truth
/schemas/menu.schema.json     JSON Schema (copied from docs/examples)
/public/images/menu/          item photos
/public/icons/, manifest.webmanifest
/src/                         front end (customer menu + /staff console)
/src/sw.ts                    service worker
/netlify/functions/           all server code
/scripts/validate-menu.ts, build-agents.ts
/tests/unit, /tests/e2e       Vitest + Playwright
/docs/                        this research
netlify.toml
```

**Built so far (Agent Console v1, [decisions D9](decisions.md)):** `index.html` (landing), `staff/agents/index.html` + `src/console.ts` (Console), `resources/` and `guide/` pages, `src/lib/`, `src/styles/app.css`, `netlify/functions/agents-chat.mts`, `auth-login.mts`, `auth-status.mts`, shared server code in `netlify/lib/`, build scripts in `scripts/`, tests in `tests/` (Vitest) and `tests/e2e/` (Playwright + axe). Vite builds the pages into `dist/`.

## 3.8 Sources

- Netlify, Functions overview: https://docs.netlify.com/build/functions/overview/
- Netlify, Functions configuration (60 s sync / 15 min background): https://docs.netlify.com/build/functions/configuration/
- Netlify, Functions API reference (streaming, background mode, config): https://docs.netlify.com/build/functions/api/
- Netlify, Background functions: https://docs.netlify.com/build/functions/background-functions/
- Netlify, Rate limiting: https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/
- Netlify Blobs: https://docs.netlify.com/build/data-and-storage/netlify-blobs/
- Netlify, Environment variables: https://docs.netlify.com/build/environment-variables/overview/
- Netlify, Image CDN: https://docs.netlify.com/build/image-cdn/overview/
- Netlify, Deploys and rollbacks: https://docs.netlify.com/deploy/deploy-overview/
