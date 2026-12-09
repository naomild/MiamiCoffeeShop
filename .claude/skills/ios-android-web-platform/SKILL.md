---
name: ios-android-web-platform
description: "Handle iPhone (Safari/WebKit) and Android (Chrome) differences for the PWA: Add to Home Screen, beforeinstallprompt, standalone detection, storage eviction, Dynamic Type, safe areas."
user-invocable: false
---

# iOS and Android web platform behavior

Source: `docs/02-pwa-installability-and-offline.md` §2.1.

## iPhone and iPad (all browsers use WebKit)
- **No install prompt:** `beforeinstallprompt` never fires. Show a dismissible en/es card: "Tap Share, then *Add to Home Screen*", with the Share icon inline. Hide it when installed: `matchMedia('(display-mode: standalone)').matches || navigator.standalone`.
- Add the tags `apple-touch-icon` (180 px), `apple-mobile-web-app-title`, `apple-mobile-web-app-capable` and `theme-color`.
- Storage can be evicted after inactivity, so never assume the cache exists.
- Respect **Dynamic Type** (`font: -apple-system-body` or rem scaling), the safe areas (`env(safe-area-inset-*)` with `viewport-fit=cover`), and the Reduce Transparency / Increase Contrast settings (the `prefers-reduced-transparency` and `prefers-contrast` media queries).
- Web Push exists only for home-screen apps (iOS 16.4+). We don't use it.

## Android (Chrome, Edge, Samsung Internet)
- `beforeinstallprompt` fires when the criteria are met. Catch it, then show our own "Install" button. After install, Android creates a WebAPK with a launcher icon and a splash screen from the manifest.

## Both
- Most customers arrive by **QR code** (`/?source=qr`) and never install, so the website must be fast and complete on its own.
- Test on real devices or WebKit plus mobile emulation (`devices['iPhone 15']`, `devices['Pixel 7']`).

---
_Roster skill S9. Owner: `mobile-pwa-engineer`. Shared by: `ui-designer-apple-liquid-glass`, `ux-designer-apple-hig`, `qa-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
