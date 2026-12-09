# Example: plan for "Add a Holiday Specials category with 3 drinks"

What good looks like: tasks with owners, explicit dependencies, which ones run **in parallel**,
the review gates from CLAUDE.md, and done criteria someone can check.

## Waves
| Wave | Task | Expert | Depends on | Output |
|---|---|---|---|---|
| 1 (parallel) | Draft 3 items: recipes, sizes, prices from owner's sheet, allergens, `mayContain` | menu-data-nutrition-steward | — | Item JSON + list of high-risk fields |
| 1 (parallel) | Category name, descriptions, alt text in en/es | bilingual-content-editor | — (works from owner's sheet) | Copy table |
| 1 (parallel) | Does a seasonal category need schema changes? (`availability.seasonal`) | software-architect | — | Yes/no + decision note if yes |
| 2 | USDA estimates for the 3 recipes (staff-only Function, or offline calc) | menu-data-nutrition-steward | wave 1 recipes | `nutrition` with `source: "estimated"`, `fdcIds` |
| 2 (parallel) | Card styling for a "Seasonal" badge (text + icon, not color only) | ui-designer-apple-liquid-glass | — | Token/spec diff |
| 3 | Merge data + copy into `data/menu.json`; run `npm run validate:menu` | menu-data-nutrition-steward | waves 1–2 | Diff + validator output |
| 4 (gate) | Tests: schema, filters (seasonal dates), axe on the new cards | qa-engineer | wave 3 | Test output |
| 4 (gate) | Copy review en/es against data | bilingual-content-editor | wave 3 | ✅ / changes |

## Gates before "done"
- software-architect signs off only if wave 1 said the schema changes.
- Steward lists every allergen/`mayContain`/price/calorie value as **high-risk** in the final report.
- No security review needed: no Functions, auth or allow-list changes. (If that changes, add security-engineer.)

## Done when
`npm run validate:menu` and `npm test` pass (real output pasted), axe shows 0 violations on the new cards,
owner has confirmed prices, and the docs need no change (or are updated in the same change).
