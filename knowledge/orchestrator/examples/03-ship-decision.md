# Example: ship / don't-ship decision

What good looks like: the orchestrator decides from **evidence in the reports**, names what is
missing, and never says "tests pass" without the output.

**Change:** Holiday Specials (3 items, new category) · **Date:** 2026-12-09

| Gate | Owner | Evidence in report | Status |
|---|---|---|---|
| Data valid | menu-data-nutrition-steward | `validate:menu` output: "0 errors" | ✅ |
| High-risk fields listed with sources | menu-data-nutrition-steward | 3 allergen lines, 6 prices, 6 calorie values; prices from owner's sheet | ✅ |
| Copy en/es reviewed against data | bilingual-content-editor | "Contiene: leche, nueces de árbol" matches `allergens` | ✅ |
| Tests + axe | qa-engineer | `npm test`: 148 passed; Playwright: 0 axe violations on new cards | ✅ |
| Owner confirmed prices | owner | **No confirmation in the thread** | ❌ |

**Decision: NOT READY.** Everything technical is green, but prices are a high-risk change and the owner
hasn't confirmed them. Next step: ask the owner to confirm the six prices; nothing else needs to run again.
