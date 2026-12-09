---
name: apple-hig
description: "Apply Apple's Human Interface Guidelines to a web PWA: navigation, layout, touch targets, typography, sheets and controls, platform conventions, while staying a good web citizen."
user-invocable: false
---

# Apple Human Interface Guidelines (for a web PWA)

Reference: https://developer.apple.com/design/human-interface-guidelines/

## Principles to apply
- **Clarity, deference, depth:** the food and the information lead; the chrome recedes.
- **Navigation:** a flat hierarchy. Use a sticky category bar (a segmented or scrollable tab bar) plus a search field at the top. The item detail and customizer open as a **sheet** (a `<dialog>` that slides up) rather than a new page.
- **Touch targets:** at least **44×44 pt** for primary controls (WCAG minimum 24×24 CSS px), with generous spacing between filter chips.
- **Typography:** the system font stack (`-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif`), a clear type scale (Large Title, Title, Headline, Body, Footnote), and support for Dynamic Type and up to 200 % zoom.
- **Feedback:** immediate state changes, subtle haptic-like motion (respect `prefers-reduced-motion`), and toasts for updates ("Menu updated").
- **Language and tone:** short, friendly, concrete labels in English and Spanish. Destructive or important staff actions (Approve, Mark sold out) need clear confirmation.
- **Platform fit:** support light and dark mode, safe areas, and the system accessibility settings.

## Web caveats
Don't fake native widgets badly. Use semantic HTML controls styled in an HIG spirit, keep the browser's zoom and back behavior, and don't block text selection.

Wren owns this skill, with Sable sharing it. When the HIG and WCAG conflict, **WCAG wins**.

---
_Roster skill S11. Owner: `ux-designer-apple-hig`. Shared by: `mobile-pwa-engineer`, `ui-designer-apple-liquid-glass`. Source of truth: `docs/` (see `docs/decisions.md` first)._
