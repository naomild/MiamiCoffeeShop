---
name: liquid-glass-design
description: "Design and implement Apple-style 'Liquid Glass' surfaces for the web: translucent layered materials, blur, depth, light, motion, with legibility, contrast and opaque fallbacks."
user-invocable: false
---

# Liquid Glass visual design (web)

## Material
- Glass surfaces for **chrome**, not content: the category bar, search field, bottom sheets and toasts. Item text and prices sit on solid or heavily frosted panels.
- CSS: `background: color-mix(in srgb, var(--surface) 62%, transparent); backdrop-filter: blur(20px) saturate(160%); -webkit-backdrop-filter: …; border: 1px solid rgb(255 255 255 / .35); box-shadow: 0 8px 32px rgb(0 0 0 / .12);` plus a subtle top highlight gradient for the light edge.
- Depth comes from layering (z order, shadow and blur strength) and from scale on press (0.98), not heavy outlines.

## Legibility first
- Text over glass must meet **4.5:1** (large text 3:1) against the **worst-case** background region, including food photos. Add a tint layer or raise the opacity until it passes.
- `@supports not (backdrop-filter: blur(1px))` → use an opaque surface.
- `@media (prefers-reduced-transparency: reduce)` and `(prefers-contrast: more)` → use opaque surfaces with stronger borders.
- `@media (prefers-reduced-motion: reduce)` → no shimmer or parallax.

## Color and light
A warm coffee palette (espresso browns, crema, a Miami accent such as sea-glass teal or flamingo pink, used sparingly), defined as tokens (see the design-tokens skill), with a separate dark-mode set. Accents mark state (selected chip, sold out) together with text, never color alone.

## Performance
`backdrop-filter` is costly: limit the number of glass layers on screen, avoid animating blur, and test on mid-range Android.

Sable owns this skill. Every glass change is checked by the qa-engineer's contrast tests.

---
_Roster skill S12. Owner: `ui-designer-apple-liquid-glass`. Shared by: `mobile-pwa-engineer`, `ux-designer-apple-hig`. Source of truth: `docs/` (see `docs/decisions.md` first)._
