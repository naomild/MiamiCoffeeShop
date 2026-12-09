/* Example service worker for MiamiCoffeeShop (docs/02 §2.2). In the app this lives in src/sw.ts.
 * Strategies: precache shell · SWR for /data/menu.json · network-first(3 s) for /api/availability
 * · cache-first (capped) for menu photos · everything else falls through to the network. */
const VERSION = "2026-12-09.1"; // the build injects this
const SHELL = `shell-${VERSION}`, MENU = "menu-v1", AVAIL = "availability-v1", IMAGES = "images-v1";
const KEEP = [SHELL, MENU, AVAIL, IMAGES];
const PRECACHE = ["/", "/app.js"];
const IMAGE_LIMIT = 60;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE))); // atomic: all or nothing
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (!KEEP.includes(name)) await caches.delete(name);
    await self.clients.claim();
  })());
});

// The page asks before we take over, so an open menu never changes under the customer.
self.addEventListener("message", (event) => { if (event.data?.type === "SKIP_WAITING") self.skipWaiting(); });

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (req.mode === "navigate") return event.respondWith(appShell(req));
  if (PRECACHE.includes(url.pathname)) return event.respondWith(fromShell(req)); // hashed JS/CSS/fonts/icons
  if (url.pathname === "/data/menu.json") return event.respondWith(staleWhileRevalidate(event));
  if (url.pathname === "/api/availability") return event.respondWith(networkFirst(req, AVAIL, 3000));
  if (url.pathname.startsWith("/images/menu/") || url.pathname === "/.netlify/images") return event.respondWith(cacheFirst(req));
  // /api/staff/*, /api/agents/* etc.: network only (not handled).
});

async function appShell(req) {
  try { return await fetch(req); }
  catch { return (await caches.match("/", { cacheName: SHELL })) ?? Response.error(); }
}

async function fromShell(req) {
  return (await caches.match(req, { cacheName: SHELL })) ?? fetch(req);
}

async function staleWhileRevalidate(event) {
  const cache = await caches.open(MENU);
  const cached = await cache.match(event.request);
  // Read the cached version now: once `cached` is returned to the page its body is consumed.
  const oldVersion = cached ? cached.clone().json().then((m) => m.menuVersion, () => null) : Promise.resolve(null);
  const network = fetch(event.request).then(async (res) => {
    if (res.ok) {
      const fresh = await res.clone().json().catch(() => null);
      const old = await oldVersion;
      await cache.put(event.request, res.clone());
      if (old && fresh && old !== fresh.menuVersion) notify({ type: "MENU_UPDATED", menuVersion: fresh.menuVersion });
    }
    return res;
  });
  event.waitUntil(network.catch(() => {})); // keep the worker alive for the background refresh
  return cached ?? network;
}

async function networkFirst(req, cacheName, timeoutMs) {
  const cache = await caches.open(cacheName);
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), timeoutMs));
  try {
    const res = await Promise.race([fetch(req), timeout]);
    if (res.ok) await cache.put(req, res.clone());
    return res;
  } catch {
    const cached = await cache.match(req);
    if (!cached) return new Response(JSON.stringify({ error: "offline" }), { status: 503, headers: { "content-type": "application/json" } });
    const headers = new Headers(cached.headers);
    headers.set("x-mcs-from-cache", "1"); // the page shows "Availability as of <time>"
    return new Response(cached.body, { status: cached.status, headers });
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(IMAGES);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) {
    await cache.put(req, res.clone());
    const keys = await cache.keys();
    for (const k of keys.slice(0, Math.max(0, keys.length - IMAGE_LIMIT))) await cache.delete(k); // oldest first
  }
  return res;
}

async function notify(msg) {
  for (const c of await self.clients.matchAll({ type: "window" })) c.postMessage(msg);
}
