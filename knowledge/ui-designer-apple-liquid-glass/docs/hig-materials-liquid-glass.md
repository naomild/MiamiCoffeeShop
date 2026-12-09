# Apple HIG: Materials and Liquid Glass

Sources (fetched 2026-12-09; page change log shows "Updated guidance for Liquid Glass", September 9, 2025):
- Apple HIG, Materials: https://developer.apple.com/design/human-interface-guidelines/materials
- Apple HIG, Color (Liquid Glass color): https://developer.apple.com/design/human-interface-guidelines/color#Liquid-Glass-color
- Apple, Adopting Liquid Glass: https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass
- MDN, `backdrop-filter`: https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter
- MDN, `prefers-reduced-transparency`: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-transparency
- MDN, `prefers-contrast`: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-contrast

## Key facts (quoted or closely paraphrased from the HIG)
- Apple platforms have two kinds of material: **Liquid Glass** and **standard materials**.
- "Liquid Glass forms a distinct functional layer for **controls and navigation elements** — like tab bars and sidebars — that floats above the content layer." Content scrolls and peeks through underneath.
- **"Don't use Liquid Glass in the content layer."** Use standard materials there instead (iOS: ultra-thin, thin, regular, thick).
- **"Use Liquid Glass effects sparingly."** Overuse distracts from the content it is meant to highlight.
- Two variants:
  - **regular**: blurs and adjusts the luminosity of what's behind it to keep text legible. Most system components use it; use it for components with a lot of text.
  - **clear**: more transparent; **only for components over visually rich backgrounds** (photos, video). If the content beneath is bright, **add a dark dimming layer of 35% opacity**.
- **Use vibrant colors on top of materials** so symbols and labels keep contrast; a plain gray symbol on glass can become illegible.
- The material adapts: the regular variant looks darker over dark content and lighter over light content.

## Web translation (our interpretation, not Apple's)
- The web has no Liquid Glass API. We approximate with a translucent fill + `backdrop-filter: blur() saturate()` + a hairline border + a soft highlight.
- Required fallbacks: `@supports not (backdrop-filter: blur(1px))` → opaque fill; `@media (prefers-reduced-transparency: reduce)` → opaque fill; `@media (prefers-contrast: more)` → opaque fill + stronger border; `@media (forced-colors: active)` → system colors.
- `backdrop-filter` costs GPU time: limit to the tab bar, top bar and sheets (a few surfaces), never per menu card.
- Contrast must be checked against the **worst-case backdrop** (pure white and pure black under the glass), see `examples/02-contrast-check.mjs`.

## Findings from running our check (2026-12-09)
- With a 72% glass fill, muted text failed over a black backdrop (4.21:1). We raised the fill to **80%**.
- The HIG's **35% dimming layer** gives white text only **~2.4:1** over a pure-white region of a photo, below even 3:1. We keep 35% for icon-only controls and use a **55% scrim** wherever text sits on a photo (4.76:1).
