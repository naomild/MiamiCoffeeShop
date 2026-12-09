# Example flow: install the menu on iPhone and Android

What good looks like: platform-specific paths, one decision table, no nagging, and nothing
promised that the platform can't do.

## Decision table (implemented in mobile-pwa-engineer `examples/03-install-entry.ts`)
| Situation | What we show |
|---|---|
| Already running installed (`display-mode: standalone`) | Nothing |
| Chromium fired `beforeinstallprompt` (Android Chrome, Samsung Internet, desktop Chrome/Edge) | **Install app** button in Info + one dismissible banner on the 2nd visit |
| iPhone/iPad (Safari, or Chrome/Edge/Firefox on iOS 16.4+) | **How-to card**: "Tap Share, then Add to Home Screen" with the Share glyph drawn inline |
| Anything else (e.g. Firefox desktop) | Nothing (no broken button) |

## Rules
- Ask **after value**: never on first load; the banner appears on the 2nd visit or after the customer opens an item detail.
- One dismissal hides the banner for 30 days; the Info card stays available.
- Copy never says "download" or "App Store". It says "Add to your Home Screen" / "Agregar a tu pantalla de inicio".
- After install (`appinstalled`), show a one-line confirmation, then never mention install again.
- Install entry is reachable by keyboard and VoiceOver; the iOS card's Share glyph has a text alternative ("Share button").

## Acceptance
- Android Chrome: button appears only after the event; `prompt()` is called once; dismissed outcome hides the button until the next event.
- iOS: card appears in Safari and in Chrome for iOS; never in standalone mode.
