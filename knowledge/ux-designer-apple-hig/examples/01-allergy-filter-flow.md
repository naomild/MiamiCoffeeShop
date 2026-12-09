# Example flow: "Show me drinks without milk" (allergy filter)

What good looks like: a flow that states the goal, every step and state (including empty,
offline and error), the exact copy slots, the accessibility behavior, and where we stop and
link to the FDA instead of giving advice.

**Goal:** a customer avoiding milk finds drinks that don't list milk, understands cross-contact,
and is never told something is "safe".

## Entry points
1. Menu → toolbar **Filters** button → filter sheet.
2. Search tab → typing "sin leche" / "no milk" → natural-language parser suggests the filter chip "Without: milk".

## Steps
| # | Screen | Customer does | System does |
|---|---|---|---|
| 1 | Menu | Taps **Filters** | Opens sheet (half height); focus moves to the sheet title |
| 2 | Filter sheet | Under **Leave out**, toggles **Milk** | Hides items with milk in `allergens` **and** in `mayContain` (docs/01 rule 5). Live count updates: "6 drinks" (announced via `aria-live="polite"`) |
| 2b | Filter sheet | (optional) turns on **Include items that may contain milk** | Count updates: "9 drinks"; those items show the may-contain line |
| 3 | Filter sheet | Taps **Show 6 drinks** | Sheet closes; focus returns to the Filters button, which now reads "Filters, 1 on" |
| 4 | Menu (filtered) | Scrolls | A notice sits above results (see copy) |
| 5 | Item detail | Opens an item | Shows the "Contains:" line and a separate **"May contain (shared equipment):"** line as text, never icon-only |

## Copy slots (final text by bilingual-content-editor)
- Notice above results: **"Hiding items that list milk or may contain it from shared equipment. Our kitchen is not allergen-free. If you have a food allergy, ask our staff before ordering."** + link **"Learn about food allergies (FDA)"** (es: "Información sobre alergias alimentarias (FDA)", label from docs/01 §1.5 rule 4) → https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies
- Never: "safe", "allergy-friendly", "milk-free guaranteed".

## States
- **Empty:** "No drinks match. Clear a filter to see more." + Clear button (never a dead end).
- **Offline:** filters still work (menu is cached); a status line says "Offline · menu saved Dec 9".
- **Sold out:** sold-out items stay in results with the words "Sold out today" (not hidden, not color-only), sorted last.
- **"May contain" milk:** hidden by default when Milk is left out (docs/01, rule 5: "allergen-free" means "not an ingredient", not "safe"). Shown only if the customer opts in, always with the may-contain line visible on the card.

## Accessibility
- Sheet: `role="dialog"`, `aria-modal="true"`, labelled by its title; Esc and Done close it; focus trapped while open.
- Toggles are real checkboxes (`role="switch"` acceptable) with visible labels, 44×44 targets.
- Result count changes announced politely, at most once per change.
- Reduce Motion: sheet fades instead of sliding.

## Handoffs
UI tokens/visuals → Sable · copy → bilingual-content-editor · data rules (`allergens`, `mayContain`) → menu-data-nutrition-steward · build → mobile-pwa-engineer · tests → qa-engineer.
