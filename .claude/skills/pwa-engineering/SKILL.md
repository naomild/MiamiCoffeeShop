---
name: pwa-engineering
description: "Build the installable, offline-first PWA: web app manifest, service worker (Workbox or hand-written), cache strategies per resource, update flow, and offline UX."
user-invocable: false
---

# PWA engineering

Source: `docs/02-pwa-installability-and-offline.md`.

## Installability
HTTPS (Netlify), a linked `manifest.webmanifest` with `name`/`short_name`, 192 and 512 icons (plus a maskable one), `start_url`, `display: standalone`, no `prefer_related_applications`, a `narrow` screenshot for the richer Android install UI, and a registered service worker.

## Cache strategies
| Resource | Strategy |
|---|---|
| App shell (HTML, JS, CSS, fonts, icons) | Precache, versioned by the build hash |
| `/data/menu.json` | Stale-while-revalidate; re-render when `menuVersion` changes |
| `/api/availability` | Network-first with a 2–3 s timeout, then cache; show "as of <time>" |
| Menu images (`/.netlify/images?...`) | Cache-first, about 60 entries / 30 days |
| `/staff/*`, `/api/agents/*`, `/api/auth/*`, `/api/proposals/*` | Network-only, never cached |

## Update flow
A new deploy produces a new `sw.js`, which installs and waits. Show the toast "Menu updated: tap to refresh / Menú actualizado: toca para actualizar". On tap, send `SKIP_WAITING` and reload. Delete old caches in `activate`. `sw.js`, `manifest.webmanifest` and `menu.json` are served with `Cache-Control: no-cache`.

## Offline UX
An offline banner with the saved time. Search, filters and the language switch work offline (they're client-side). Handle an empty cache after iOS eviction by re-downloading gracefully.

PWA only, with no Capacitor unless ordering, payments or push are added (`docs/02` §2.3).

---
_Roster skill S8. Owner: `mobile-pwa-engineer`. Shared by: `software-architect`, `qa-engineer`, `netlify-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
