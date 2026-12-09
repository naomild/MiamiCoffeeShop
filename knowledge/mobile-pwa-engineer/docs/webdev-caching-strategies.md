# Service worker caching strategies (web.dev + MDN)

Sources (fetched 2026-12-09):
- web.dev, Serving (Learn PWA: caching strategies): https://web.dev/learn/pwa/serving
- web.dev, Caching (Learn PWA): https://web.dev/learn/pwa/caching
- web.dev, Service workers (Learn PWA, lifecycle): https://web.dev/learn/pwa/service-workers
- MDN, Caching (PWA guide): https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Caching
- MDN, Service Worker API: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API

## Key facts
- Strategies named by web.dev: **cache first**, **network first**, **stale-while-revalidate**, **network only**, **cache only**, and custom combinations such as **network first with a timeout**.
- **Precache** the app shell in the `install` event with `cache.addAll([...])`. `addAll` is atomic: if one request fails, nothing is cached and install fails.
- `event.waitUntil(promise)` keeps install/activate alive until the promise settles.
- In `activate`, delete caches whose names aren't in the current version list. `clients.claim()` lets the new worker control already-open pages.
- A new worker **waits** until all tabs using the old one close, unless it calls `self.skipWaiting()`. Common pattern: the page shows "Update available", and on tap posts a message; the worker calls `skipWaiting()`, and the page reloads on `controllerchange`.
- Only `GET` requests can be stored with the Cache API. Respond only to what you mean to handle and let everything else fall through to the network.
- Respect cache size: runtime caches for images should be capped (entries and age).
- **Errata in web.dev's stale-while-revalidate sample:** it calls `cache.match(url)` / `fetch(url)` with a `url` variable that is never defined in that snippet. Use `event.request` (as `examples/02-sw.js` does).

## What this means for MiamiCoffeeShop (docs/02 §2.2)
| Resource | Strategy |
|---|---|
| App shell | Precache at install, versioned with the build |
| `/data/menu.json` | Stale-while-revalidate, then `postMessage` the page if `menuVersion` changed |
| `/api/availability` | Network first with a 3 s timeout, cache fallback, page shows "as of" time |
| Menu photos | Cache first, separate cache capped ~60 entries |
| `/api/*` staff routes | Network only (never cache staff data) |
