# Apple HIG: Accessibility (interaction) + WCAG 2.2 behavior

Sources (fetched 2026-12-09):
- Apple HIG, Accessibility: https://developer.apple.com/design/human-interface-guidelines/accessibility
- Apple HIG, Motion: https://developer.apple.com/design/human-interface-guidelines/motion
- Apple HIG, VoiceOver: https://developer.apple.com/design/human-interface-guidelines/voiceover
- W3C, WCAG 2.2 (2.4.11 Focus Not Obscured, 2.5.7 Dragging Movements, 2.5.8 Target Size Minimum, 3.3.7 Redundant Entry): https://www.w3.org/TR/WCAG22/

## Key facts
- **Control size**: iOS default **44×44 pt**, minimum **28×28 pt**. Leave room between controls (about **12 pt padding** around bezeled controls, about **24 pt** around controls without a bezel).
- **Convey information with more than color alone.**
- **Support larger text** (at least 200%) and let layouts reflow rather than truncate.
- **Reduce Motion**: replace large movement (slides, zooms, parallax) with fades or no animation; avoid animating blur; never flash.
- **VoiceOver**: every element needs a concise label; group related info so a card reads as one sensible sentence; announce changes that happen off-focus.
- WCAG 2.2 additions to design for:
  - **2.4.11 Focus Not Obscured (Minimum)**: the focused element must not be fully hidden by sticky bars (our floating tab bar!).
  - **2.5.7 Dragging Movements**: anything done by dragging (e.g. resizing a sheet) needs a single-pointer alternative (a button).
  - **2.5.8 Target Size (Minimum)**: 24×24 CSS px, or enough spacing. We design to 44×44.
  - **3.3.7 Redundant Entry**: don't make people re-enter what they already gave in the same flow.

## What this means for MiamiCoffeeShop
- Add `scroll-padding-bottom` equal to the tab bar height so focused items are never hidden under it (2.4.11).
- The filter sheet has a Done button and an "Expand" button, not only a drag handle (2.5.7).
- Item cards read as: "Café con leche. 4 dollars 25, 190 calories. Contains milk. Sold out today." (order agreed with the bilingual editor).
