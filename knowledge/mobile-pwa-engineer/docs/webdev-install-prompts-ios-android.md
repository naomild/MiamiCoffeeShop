# Install prompts on Android and iOS (web.dev + MDN)

Sources (fetched 2026-12-09):
- web.dev, How to provide your own in-app install experience: https://web.dev/articles/customize-install
- web.dev, Installation prompt (Learn PWA): https://web.dev/learn/pwa/installation-prompt
- web.dev, Installation (Learn PWA, platform support incl. iOS/iPadOS): https://web.dev/learn/pwa/installation
- MDN, BeforeInstallPromptEvent: https://developer.mozilla.org/en-US/docs/Web/API/BeforeInstallPromptEvent
- MDN, Trigger installation from your PWA: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Trigger_install_prompt

## Key facts: Chromium (Android, desktop)
- When the app meets the install criteria, the browser fires `beforeinstallprompt` on `window`.
- Pattern: call `event.preventDefault()` to stop the default mini-infobar, **save the event**, show your own Install button, and on click call `savedEvent.prompt()`.
- `prompt()` can be called **only once** per saved event. Read `await savedEvent.userChoice` → `{ outcome: "accepted" | "dismissed", platform }`, then discard the event.
- `appinstalled` fires on `window` after a successful install: hide the button and clear the saved event.
- `BeforeInstallPromptEvent` is **non-standard** and is **not supported in Safari or Firefox**. Feature-detect, never assume.
- On Android, a WebAPK (a real installed app with an app-drawer entry) is minted only by **Chrome with Google Play Services** and by **Samsung Internet**. Other browsers may add a shortcut instead.
- `description` and `screenshots` in the manifest produce a richer install dialog on Android.

## Key facts: iOS / iPadOS
- There is **no install prompt and no `beforeinstallprompt`** on iOS. Users install with **Share → Add to Home Screen**.
- Since **iOS/iPadOS 16.4**, Add to Home Screen also works from Chrome, Edge, Firefox and Orion on iOS (all use WebKit).
- Show install instructions only when the app is **not** already running standalone: `matchMedia('(display-mode: browser)').matches` (and `navigator.standalone !== true`).
- Use `<link rel="apple-touch-icon" href="/icons/apple-touch-icon-180.png">` for the home-screen icon.

## What this means for MiamiCoffeeShop
- One `InstallEntry` component with three states: `prompt` (Chromium event saved), `ios-howto` (iOS Safari/other iOS browser, not standalone), `hidden` (already installed or unsupported).
- Never nag: the iOS how-to card is dismissible and remembers dismissal in `localStorage`.
- `examples/03-install-entry.ts` implements the state decision as a pure, tested function.
