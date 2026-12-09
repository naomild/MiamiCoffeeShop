---
name: design-tokens
description: "Define and use the MiamiCoffeeShop design system as CSS custom properties: color (light/dark), type scale, spacing, radius, elevation, glass material and motion tokens, plus component specs."
user-invocable: false
---

# Design systems and tokens

## Token files
`src/styles/tokens.css` defines all tokens as CSS custom properties on `:root`, with `@media (prefers-color-scheme: dark)` overrides. Components use tokens only, never raw hex values or pixel values.

## Token groups
- **Color:** `--color-bg`, `--color-surface`, `--color-surface-glass`, `--color-text`, `--color-text-secondary`, `--color-accent`, `--color-danger` (sold out and allergen warnings), `--color-focus`. Every text/background pair is documented with its contrast ratio, at least 4.5:1.
- **Type:** `--font-sans` (system stack), a rem-based scale `--text-footnote` … `--text-large-title`, `--leading-body: 1.5`.
- **Space:** a 4 px base (`--space-1` = 0.25rem … `--space-8` = 2rem).
- **Radius:** `--radius-card: 20px`, `--radius-chip: 999px`, `--radius-sheet: 28px`.
- **Elevation and glass:** `--shadow-1..3`, `--glass-blur: 20px`, `--glass-opacity: .62`.
- **Motion:** `--ease-standard`, `--dur-fast: 120ms`, `--dur-base: 220ms`, all disabled under `prefers-reduced-motion`.

## Component specs (keep in `docs/` or Storybook-like HTML pages)
Item card, size row, allergen line, dietary chip, filter chip, category bar, search field, customizer sheet, toast, offline banner, iOS install card, staff toggle, diff viewer, approve bar. Each spec lists its states (default, pressed, focused, selected, disabled, sold out) and its tokens.

Sable owns the tokens, and Wren reviews them for usability. The Agent Console UI reuses the same tokens.

---
_Roster skill S13. Owner: `ui-designer-apple-liquid-glass`. Shared by: `mobile-pwa-engineer`, `agent-console-engineer`, `ux-designer-apple-hig`. Source of truth: `docs/` (see `docs/decisions.md` first)._
