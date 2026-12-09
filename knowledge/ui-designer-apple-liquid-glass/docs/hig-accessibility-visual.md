# Apple HIG: Accessibility (visual design)

Sources (fetched 2026-12-09; page change log: "Expanded and refined all guidance", March 7, 2025):
- Apple HIG, Accessibility: https://developer.apple.com/design/human-interface-guidelines/accessibility
- Apple HIG, Typography: https://developer.apple.com/design/human-interface-guidelines/typography
- Apple HIG, Dark Mode: https://developer.apple.com/design/human-interface-guidelines/dark-mode
- W3C, WCAG 2.2 contrast (1.4.3) and non-text contrast (1.4.11): https://www.w3.org/TR/WCAG22/

## Key facts
- **Support larger text sizes**: ideally let people enlarge text by **at least 200%**.
- Use recommended type sizes: iOS/iPadOS **default 17 pt, minimum 11 pt**.
- **Contrast minimums** (HIG table, matching WCAG AA):
  | Text size | Weight | Minimum ratio |
  |---|---|---|
  | up to 17 pt | all | 4.5:1 |
  | 18 pt | all | 3:1 |
  | all | bold | 3:1 |
- If default colors don't meet this, at least provide a higher-contrast scheme when **Increase Contrast** is on. Check contrast in **both light and dark** appearances.
- **Prefer system-defined colors**; they have accessible variants.
- **Convey information with more than color alone** (shapes, icons, text). Red/green and blue/orange pairings are hard for many color-blind people.
- Controls: iOS **default 44×44 pt, minimum 28×28 pt**.
- **Be cautious with fast-moving and blinking animations**; honor Reduce Motion.

## What this means for MiamiCoffeeShop
- Our body text is 17px-equivalent (`1.0625rem`), never below 11px-equivalent; all text tokens meet 4.5:1 in light and dark, and over glass against worst-case backdrops.
- Allergen and dietary chips always have a **text label and an icon**; color is decoration only. "Sold out" is text, not just a gray-out.
- Tokens are checked by `examples/02-contrast-check.mjs`; add new pairs there when you add a token.
