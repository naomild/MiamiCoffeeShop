---
name: accessibility-testing
description: "Test MiamiCoffeeShop accessibility: axe-core in Playwright, contrast over glass and photos, keyboard and focus checks, zoom and large text, VoiceOver and TalkBack scripts, en/es lang checks."
user-invocable: false
---

# Accessibility testing

Source: `docs/05-testing-and-accessibility.md` §5.3.

## Automated (every CI run)
- `@axe-core/playwright` on: the home menu, filtered results, the item sheet open, Spanish mode, offline mode, the staff login, staff availability, and an Agent Console proposal. Fail on any violation at the "serious" or "critical" impact level.
- Assertions:
  - `html[lang]` equals the selected language.
  - Every `img` has `alt` (or `alt=""` with `aria-hidden`).
  - Every card contains the text "Contains:"/"Contiene:" when it has allergens.
  - Sold-out items show the text label.
- Keyboard: Tab through the main flow; the focus indicator is visible (screenshot check), and the dialog traps and restores focus.
- Reflow: 320×640 viewport at 200 % zoom, with no horizontal scroll.

## Manual (before each release)
- VoiceOver (iPhone Safari and the installed PWA), TalkBack (Android Chrome and the installed PWA): hear the name, sizes, prices, calories, "Contains", "May contain" and the sold-out status; navigate headings with the rotor.
- iOS Larger Text at maximum; Android font size at maximum.
- Reduce Transparency and Increase Contrast on: glass becomes opaque and stays legible.
- Contrast spot checks over the actual food photos (axe can't judge text over images).

Record the results in the release checklist and file issues with screenshots and the WCAG criterion number.

---
_Roster skill S29. Owner: `qa-engineer`. Shared by: `ui-designer-apple-liquid-glass`, `ux-designer-apple-hig`. Source of truth: `docs/` (see `docs/decisions.md` first)._
