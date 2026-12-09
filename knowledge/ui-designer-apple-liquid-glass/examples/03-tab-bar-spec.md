# Example: component spec — customer tab bar (glass, functional layer)

What good looks like: one spec a front-end engineer can build without guessing, with every value
pointing to a token, every state listed, and the fallbacks and accessibility checks written down.

**Owner:** Sable (visual) · **Behavior:** Wren (see `ux-designer-apple-hig/examples`) · **Builds:** mobile-pwa-engineer

## Anatomy
Floating bar, inset `12px` from the left, right and bottom safe-area edges
(`bottom: calc(12px + env(safe-area-inset-bottom))`). Three tabs: **Menu · Search · Info** (es: **Menú · Buscar · Info**).
Each tab: SF-style outline icon (24px) above a single-word label.

## Tokens
| Property | Token / value |
|---|---|
| Surface | `.glass` (regular variant): `--glass-fill`, `--glass-border`, `--glass-blur` |
| Corner radius | `999px` (capsule) |
| Label | 12px (0.75rem), weight 600, `--color-text` (above the HIG 11 pt minimum) |
| Inactive icon + label | `--color-text-muted` (≥ 5.2:1 on glass, worst backdrop, light and dark) |
| Selected | `--color-accent` icon + label **and** a filled icon (not color alone) |
| Target | each tab ≥ `--target-min` (44×44) |
| Focus | `:focus-visible` 3px `--color-accent` ring |

## States
Default · Selected (`aria-current="page"`) · Pressed (scale 0.97, 160ms; no scale under Reduce Motion) · Focus-visible.
No disabled state: HIG says not to disable or hide tabs.

## Fallbacks
- Reduce Transparency, Increase Contrast, no `backdrop-filter`: opaque `--color-surface`, 1px `--color-text` border under Increase Contrast.
- Forced colors: `Canvas` / `CanvasText`, selected tab gets `Highlight`.
- At 200% text size the labels may wrap to two lines; the bar grows, it never truncates.

## Do / Don't
- ✅ Glass only on this bar, the top bar and sheets. ❌ No glass on menu cards (content layer).
- ✅ Content scrolls underneath; add `padding-bottom` to the list so the last item is reachable.
- ❌ No badges except a critical one (none today).

## Acceptance checks
- `02-contrast-check.mjs` passes. axe has no violations with the bar visible, light and dark.
- VoiceOver reads "Menu, tab, 1 of 3, selected".
