---
name: wcag-accessibility
description: "Make MiamiCoffeeShop meet WCAG 2.2 AA: semantics, screen readers, contrast (including glass over photos), target size, focus, text resize, motion/transparency preferences, info not conveyed by color alone."
user-invocable: false
---

# Accessibility (WCAG 2.2 AA)

Source: `docs/05-testing-and-accessibility.md` §5.3.

## Requirements checklist
- **Semantics:** `<article>` cards, a heading hierarchy, a `<dl>` for sizes, native form controls with labels, `<fieldset>`/`<legend>` for filter groups, `<dialog>` for sheets, and a "Skip to menu" link.
- **Screen readers:** prices, calories and allergens as text; one polite live region for customizer totals and filter result counts; debounced search announcements.
- **Contrast:** text 4.5:1, large text 3:1, UI components and focus rings 3:1, also over glass and photos (worst case).
- **Target size:** at least 24×24 CSS px (2.5.8); 44×44 pt for primary controls.
- **Focus:** always visible (2.4.7, 2.4.11); dialogs trap focus and return it to the trigger.
- **Resize and reflow:** works at 200 % zoom and 320 px width; no `user-scalable=no`; base font 16 px or larger in rem.
- **Not color alone (1.4.1):** allergens in words, "Sold out today" as text, "≈ estimated" with the symbol and text, selected chips with a check and `aria-pressed`.
- **Alt text:** describe the drink or food (vessel, hot or iced, toppings) in en and es; decorative images get `alt=""`.
- **Language:** `<html lang>` matches the UI; mixed-language spans get `lang` (3.1.2).
- **Preferences:** `prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast`, and dark mode.

When a design idea conflicts with these, accessibility wins. Raise the trade-off to the orchestrator.

---
_Roster skill S15. Owner: `ux-designer-apple-hig`. Shared by: `mobile-pwa-engineer`, `ui-designer-apple-liquid-glass`, `qa-engineer`, `bilingual-content-editor`. Source of truth: `docs/` (see `docs/decisions.md` first)._
