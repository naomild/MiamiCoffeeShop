# Installability and the web app manifest (MDN)

Sources (fetched 2026-12-09):
- MDN, Making PWAs installable: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
- MDN, Web app manifest reference: https://developer.mozilla.org/en-US/docs/Web/Manifest
- MDN, `display` member: https://developer.mozilla.org/en-US/docs/Web/Manifest/Reference/display
- MDN, Trigger installation from your PWA: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Trigger_install_prompt

## Key facts
- To be installable in Chromium browsers, the manifest must contain:
  - `name` or `short_name`
  - `icons` including a **192px** and a **512px** icon
  - `start_url`
  - `display` and/or `display_override`
  - and must **not** have `prefer_related_applications: true` (or have it absent/false).
- The page must be served over **HTTPS** (`localhost` counts as a secure context for development).
- Link the manifest from every page: `<link rel="manifest" href="/manifest.webmanifest">`.
- `display` values: `fullscreen`, `standalone`, `minimal-ui`, `browser`. The browser falls back down that chain if a mode is unsupported. `display_override` is an ordered list tried before `display`.
- `scope` limits which URLs are "inside" the app; navigations outside scope open in a browser UI.
- Icons can declare `purpose: "maskable"` so Android can crop them to its shape; keep important content in the central safe zone.
- `description` and `screenshots` are optional; Chromium on **Android** uses them to show a richer install dialog. They don't affect iOS.
- The `(display-mode: standalone)` media query tells you whether the app is running installed. On iOS, `navigator.standalone` is the older, non-standard equivalent.

## What this means for MiamiCoffeeShop
- Our manifest (docs/02 §2.1) uses `start_url: "/?source=pwa"`, `scope: "/"`, `display: "standalone"`, 192 + 512 + maskable 512 icons.
- Never add `prefer_related_applications` (we have no native app).
- Keep `name` bilingual-neutral ("Miami Coffee Shop Menu"); translated UI comes from i18n, not the manifest.
- `examples/01-check-manifest.mjs` checks these rules in CI-style asserts.
