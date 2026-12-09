# 2. Installability and offline use

**Goal:** customers can add the menu to their home screen on iPhone and Android, and it still opens (with the last known menu and photos) on weak café Wi-Fi or with no connection at all.

---

## 2.1 What makes a PWA installable

Requirements on all platforms ([MDN: Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)):

1. The site is served over **HTTPS**. Netlify does this automatically, including on custom domains.
2. There's a **web app manifest** linked from every page: `<link rel="manifest" href="/manifest.webmanifest">`.
3. The manifest includes at least `name` or `short_name`, `icons` (**192×192 and 512×512** PNGs; add a `maskable` one), `start_url`, and `display` set to `standalone`, `fullscreen` or `minimal-ui`. It must **not** have `prefer_related_applications: true`.
4. There's a **service worker**. Chrome no longer strictly requires a `fetch` handler for the install prompt, but we need one for offline support anyway.

Manifest for this app (`public/manifest.webmanifest`):

```json
{
  "id": "/",
  "name": "Miami Coffee Shop Menu",
  "short_name": "MCS Menu",
  "description": "Menu, prices, calories and allergens. Menú, precios, calorías y alérgenos.",
  "lang": "en",
  "dir": "ltr",
  "start_url": "/?source=pwa",
  "scope": "/",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#FFF8F0",
  "theme_color": "#5B3A29",
  "categories": ["food", "lifestyle"],
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "screenshots": [
    { "src": "/screenshots/menu-narrow.png", "sizes": "1080x1920", "type": "image/png", "form_factor": "narrow", "label": "Menu" }
  ],
  "shortcuts": [
    { "name": "Seasonal specials", "url": "/?category=seasonal" },
    { "name": "Menú en español", "url": "/?lang=es" }
  ]
}
```

The `screenshots` entry with `form_factor: "narrow"` gives Android Chrome its richer install dialog ([whatpwacando.today: Installation](https://whatpwacando.today/installation/)).

### Android (Chrome, Edge, Samsung Internet)

- When the criteria above are met, the browser offers **Install app** in its menu and fires **`beforeinstallprompt`**. The app can catch that event and show its own **Install** button.
- After install, Android creates a WebAPK: the app gets a proper launcher icon, its own task-switcher entry and a splash screen built from the manifest.

### iPhone and iPad (Safari, and every iOS browser, since all use WebKit)

- **iOS has no install prompt.** Safari never fires `beforeinstallprompt`, so a custom Install button does nothing ([MDN: BeforeInstallPromptEvent](https://developer.mozilla.org/en-US/docs/Web/API/BeforeInstallPromptEvent); [MobiLoud: PWAs on iOS](https://www.mobiloud.com/blog/progressive-web-apps-ios/)). Users install it through **Share → Add to Home Screen**. Since iOS 16.4 this also works from third-party iOS browsers.
- So detect iOS and show a short, dismissible **how-to card** ("Tap Share, then *Add to Home Screen*", with the Share icon drawn inline, in both languages). Don't show it when the app already runs standalone: `window.matchMedia('(display-mode: standalone)').matches || navigator.standalone`.
- Add iOS-specific tags. iOS reads the manifest, but these make the result reliable:
  ```html
  <link rel="apple-touch-icon" href="/icons/apple-touch-icon-180.png">
  <meta name="apple-mobile-web-app-title" content="MCS Menu">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="default">
  <meta name="theme-color" content="#5B3A29">
  ```
- iOS limits that matter here:
  - Storage for a site can be evicted after a period of **no use** (Safari's intelligent tracking prevention policy). An installed home-screen app is treated better than a Safari tab, but the menu must handle an empty cache and **re-download gracefully**.
  - Web Push works only for apps added to the home screen (iOS 16.4+). We don't need push for a menu.

### A QR code on every table

The most realistic way customers get here is a **QR code on the counter and tables** pointing to `https://<site>/?source=qr`. Most visitors will never install the app, so the **website itself has to be fast and useful**. Installing is a bonus for regulars.

---

## 2.2 Offline and weak-Wi-Fi strategy

Caching strategies follow [MDN: Caching](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Caching) and the [Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API).

| Resource | Strategy | Why |
|---|---|---|
| App shell (`/`, `index.html`, JS, CSS, fonts, icons) | **Precache** at install, versioned with the build | Opens instantly and offline |
| `/data/menu.json` | **Stale-while-revalidate**: serve from cache immediately, fetch a fresh copy in the background, then tell the page | Instant on bad Wi-Fi, and always eventually fresh |
| `/api/availability` (today's sold-out list) | **Network-first with a 2–3 s timeout**, falling back to cache | Sold-out status should be fresh. If the network is slow, show the cached status with a note: "Availability as of 9:14 AM". |
| Menu photos (`/.netlify/images?...`) | **Cache-first**, in a separate runtime cache capped at about 60 entries / 30 days | Photos rarely change, and image URLs are versioned |
| `/staff/*`, `/api/agents/*`, `/api/auth/*` | **Network-only, never cached** | Authenticated, sensitive and dynamic |

Workbox ([Chrome Developers: Workbox](https://developer.chrome.com/docs/workbox)) generates this with a few lines (`precacheAndRoute`, `StaleWhileRevalidate`, `NetworkFirst({ networkTimeoutSeconds: 3 })`, `CacheFirst` + `ExpirationPlugin`). A hand-written service worker of about 100 lines also works. Choose one and keep it in `src/sw.ts`.

### Updating the cache when the menu changes

1. Every menu change bumps **`menuVersion`** in `menu.json`. The schema requires the `YYYY-MM-DD.N` pattern, and the Approve flow bumps it automatically.
2. The build stamps the service worker with the **build hash** (Workbox's precache manifest does this). A new deploy means a new `sw.js` byte-for-byte, so the browser installs the new worker.
3. The new worker precaches the new shell and then **waits**. The page shows a small toast: *"Menu updated: tap to refresh / Menú actualizado: toca para actualizar"*. Tapping it sends `SKIP_WAITING` and reloads. Don't force-reload while someone is reading.
4. For `menu.json`, stale-while-revalidate already fetches the new file. When its `menuVersion` differs from the one on screen, the page re-renders, or shows the same toast.
5. Serve `sw.js`, `manifest.webmanifest` and `menu.json` with `Cache-Control: no-cache` (in `netlify.toml`), so the browser revalidates them with the CDN every time. Hashed assets get `max-age=31536000, immutable`.
6. Delete old caches in the `activate` event, using cache names prefixed with the version.

### Offline UX

- Show a **"You're offline: showing the menu saved on <time>"** banner, read from `updatedAt` and the cache timestamp.
- Mark sold-out data as possibly out of date when it comes from the cache.
- The search, filters and language switcher all work offline because they run on the client ([01](01-use-case-and-menu-data-model.md) §1.3).

---

## 2.3 When would a native wrapper (Capacitor) be needed?

[Capacitor](https://capacitorjs.com/docs) wraps the same web code in a native iOS or Android shell that you publish to the App Store and Google Play.

| Need | PWA enough? | Capacitor? |
|---|---|---|
| Browse menu, search, filters, offline, bilingual | ✅ | — |
| Home-screen icon | ✅ (manual on iOS) | — |
| Listing in the App Store / Play Store | ❌ (Play allows a PWA through a TWA wrapper) | ✅ |
| Push notifications ("Lavender latte is back!") on iOS | Partly (iOS 16.4+, only after the user installs it) | ✅ reliable |
| Apple Pay / Google Pay in-app ordering, loyalty card in Wallet, NFC tap-to-earn | Limited (Payment Request API on the web only) | ✅ |
| Background location ("you're near the shop") or geofencing | ❌ | ✅ |
| One-tap install prompt on iPhone | ❌ | ✅ (App Store) |

**Recommendation:** ship as a **PWA only**. A menu doesn't need native APIs, and store review, fees and update cycles would slow down daily menu changes. Look at Capacitor (or a Play Store TWA) only if the shop later adds **ordering with payments, loyalty or marketing push**. The web code and `menu.json` would carry over unchanged.

---

## 2.4 Sources

- MDN, Progressive web apps: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps
- MDN, Making PWAs installable: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
- MDN, Web app manifest reference: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest
- MDN, Caching (PWA guide): https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Caching
- MDN, Offline and background operation: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation
- MDN, BeforeInstallPromptEvent (not supported in Safari): https://developer.mozilla.org/en-US/docs/Web/API/BeforeInstallPromptEvent
- MobiLoud, PWAs on iOS (2026 guide): https://www.mobiloud.com/blog/progressive-web-apps-ios/
- What PWA Can Do Today, Installation: https://whatpwacando.today/installation/
- web.dev, Install criteria and richer install UI: https://web.dev/learn/pwa/installation
- Chrome Developers, Workbox: https://developer.chrome.com/docs/workbox
- Capacitor docs: https://capacitorjs.com/docs
