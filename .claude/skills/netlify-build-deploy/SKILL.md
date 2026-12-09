---
name: netlify-build-deploy
description: "Own MiamiCoffeeShop's Netlify build and operations: netlify.toml, build-command gates (schema, tests), headers and caching, Image CDN, env var scopes, deploys, rollback, Free-plan constraints."
user-invocable: false
---

# Netlify build, deploy and operations

Source: `docs/03-architecture.md` §3.3–3.6, decisions D3/D4.

## Build command (each step must pass, or the deploy is aborted and the old deploy stays live)
`npm run validate:menu && npm test && npm run build && npm run build:agents`

## netlify.toml essentials
- `[build] publish = "dist"`
- `[functions] directory = "netlify/functions"`, `node_bundler = "esbuild"`, `included_files` (agents, skills, schema)
- Headers: `no-cache` for `/sw.js` and `/data/menu.json`; `immutable` for hashed `/assets/*`; a CSP (`default-src 'self'; connect-src 'self'; frame-ancestors 'none'`), `Referrer-Policy`, `X-Content-Type-Options`, `Permissions-Policy`

## Env vars (read only by Functions)
`ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `GITHUB_REPO`, `FDC_API_KEY`, `STAFF_PASSWORD_HASH`, `SESSION_SECRET`, `AGENT_DAILY_BUDGET_USD`.
- **Free-plan caveat:** variable scopes (Builds / Functions / Runtime) are a Pro/Enterprise feature, so on Free every variable is also visible to the build. Compensate: never use `VITE_`-prefixed secrets, never read secrets in build scripts, mark them "Contains secret values" if the plan offers it, and grep `dist/` in CI for secret patterns (see decisions.md open questions).
- Never put env vars in `netlify.toml`: Functions can't read them there, and they override UI values.

## Deploys
- **Approve commits straight to `main`** (D3), so every approval is a production deploy. Keep build time short.
- Rollback: Netlify UI → Deploys → "Publish deploy" on the last good one, then `git revert` the bad commit so the repo matches.
- **Free plan (D4):** no paid password protection, 2 rate-limit rules, and watch the monthly build-minute and function-invocation quotas in the Netlify usage page.

## Images
`/.netlify/images?url=/images/menu/<id>.webp&w=600&fm=avif&q=70` with a `srcset` of 300/600/900.

---
_Roster skill S20. Owner: `netlify-engineer`. Shared by: `orchestrator`, `software-architect`, `security-engineer`, `qa-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
