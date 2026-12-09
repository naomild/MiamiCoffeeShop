# Example: a good skill file (annotated)

What good looks like: description first-sentence = the use case; body = the house rules and steps
that are stable; links to `knowledge/` for source notes instead of copying them.

```markdown
---
name: pwa-engineering
description: "Build the installable, offline-first PWA: web app manifest, service worker (Workbox or hand-written), cache strategies per resource, update flow, and offline UX."
user-invocable: false          # knowledge for agents, not a /command
---
# PWA engineering (MiamiCoffeeShop)

## Rules
1. Strategies per resource follow docs/02 §2.2 (precache shell, SWR menu.json, network-first 3 s availability, cache-first photos).
2. Never cache /api/staff/*, /api/agents/*, /api/proposals/*.
3. Update flow: the page asks before skipWaiting().

## Reference
- Source notes and a tested service worker: knowledge/mobile-pwa-engineer/ (docs/webdev-caching-strategies.md, examples/02-sw.js).
```

Checks: `---` on line 1; `name` matches the folder; description under 1,536 characters;
no `disable-model-invocation: true` (it would block preloading); file well under 500 lines.
