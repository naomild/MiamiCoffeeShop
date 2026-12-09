---
name: software-architecture
description: "Apply and defend the MiamiCoffeeShop architecture: static Netlify site + Netlify Functions + Netlify Blobs, no other servers; repo layout, API boundaries, data flow and trade-offs."
user-invocable: false
---

# Software architecture

Source of truth: `docs/03-architecture.md` and `docs/decisions.md` (D1).

## The architecture
- **Static front end** (Vite + TypeScript, light or no framework) served by the Netlify CDN; a service worker for offline use.
- **Netlify Functions (v2, TypeScript)** for everything server-side: availability, auth, USDA nutrition estimates (staff only), agent chat (Claude API), agent jobs (background), proposals and Approve (GitHub API).
- **Netlify Blobs** for live state: `availability`, `agent-jobs`, `proposals`, `ratelimit`, `sessions`, `fdc-cache`, `audit-log`, `agent-chats`.
- **`data/menu.json`** in Git is the single source of truth for the menu. It's validated by `schemas/menu.schema.json` in the build.
- **No other servers or databases.** Netlify **Free** plan (D4).

## Change flow
Approve (or a developer commit) → `main` → Netlify build: validate the menu → tests → build → build agents.json → atomic deploy. A failed build never goes live. Roll back with "Publish deploy" plus `git revert`.

## Repo layout (target)
`.claude/agents`, `.claude/skills`, `data/menu.json`, `schemas/`, `public/images/menu/`, `public/icons/`, `src/`, `src/sw.ts`, `netlify/functions/`, `scripts/`, `tests/unit`, `tests/e2e`, `docs/`, `netlify.toml`, `CLAUDE.md`.

## Review checklist for any design change
- Does it fit within the 60 s synchronous / 15 min background function limits?
- Does it need state? Use Blobs, not a new service.
- Does it expose a secret to the browser? It must not.
- Does it work offline for customers?
- Does it respect the decisions log? If not, escalate to the lead through the orchestrator.
- Write a short decision note in `docs/decisions.md` (proposed, then accepted by the lead) for any new architectural choice.

---
_Roster skill S4. Owner: `software-architect`. Shared by: `mobile-pwa-engineer`, `security-engineer`, `agent-console-engineer`, `netlify-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
