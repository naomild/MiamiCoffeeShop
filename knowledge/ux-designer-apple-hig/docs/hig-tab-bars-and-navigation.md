# Apple HIG: Tab bars and navigation

Sources (fetched 2026-12-09):
- Apple HIG, Tab bars: https://developer.apple.com/design/human-interface-guidelines/tab-bars
- Apple HIG, Sheets: https://developer.apple.com/design/human-interface-guidelines/sheets
- Apple HIG, Searching: https://developer.apple.com/design/human-interface-guidelines/searching
- Apple HIG, Layout (safe areas): https://developer.apple.com/design/human-interface-guidelines/layout

## Key facts (tab bars)
- A tab bar lets people **navigate between top-level sections**. **Use it for navigation, not for actions** (actions go in toolbars or on screen).
- **Keep the tab bar visible** across the app's sections. Hiding it is acceptable only when a modal view covers it.
- **Avoid overflow tabs**: keep the count small (more than about five on iPhone becomes a "More" tab, which hides content).
- **Don't disable or hide tabs** when their content is unavailable; show the tab and explain inside it why it's empty.
- **Use concise, single-word labels** where possible, with a recognizable symbol for each.
- **Badges** only for critical information; don't overuse them.
- On iOS (Liquid Glass era) the tab bar **floats above content** on the glass layer, can minimize on scroll, and can include a **separate search tab at the trailing end**.
- Selection is shown by tint and a filled symbol, not by color alone.

## Key facts (sheets and search)
- Sheets present a scoped task (e.g. filters) and should be dismissible by swipe and with a visible button (Done / Cancel). Use a resizable (half → full) sheet when people may want to see the content behind.
- Search: show recent/suggested searches, search as people type when results are local and fast, and keep the query visible.

## What this means for MiamiCoffeeShop
- Customer tabs: **Menu · Search · Info** (es: Menú · Buscar · Info). "Install" is an action, so it is **not** a tab: it's a card in Info and a one-time banner.
- Filters live in a **sheet** opened from the Menu toolbar; the sheet shows a live result count ("12 drinks") and a "Clear" button.
- Staff Console is a separate area (`/staff/agents`), not a customer tab.
