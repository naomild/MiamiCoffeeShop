# Example: reviewing a high-risk menu proposal

What good looks like: every allergen, `mayContain`, dietary-tag, price and calorie change is
listed on its own line, with the evidence and a decision. Nothing high-risk is approved on an
agent's word alone.

**Proposal:** `p_4c1` from bilingual-content-editor, "Add oat milk option copy and update iced oat lavender latte"
**Reviewer:** menu-data-nutrition-steward · 2026-12-09

## ⚠️ High-risk changes (each needs evidence)
Item: `iced-oat-lavender-latte` (values as in `docs/examples/menu.sample.json`)

| Field | Before | After | Evidence | Decision |
|---|---|---|---|---|
| `allergens` | `[]` | `[]` | Supplier spec sheet for the oat milk: no milk, no wheat | ✅ unchanged |
| `mayContain` | `["milk","tree-nuts"]` | `["milk","tree-nuts"]` | Shared steam wand; oat milk made in a facility with almonds | ✅ unchanged |
| `dietaryTags` | `["vegan","vegetarian","dairy-free","nut-free"]` | `+ "gluten-free"` | None: oats are often cross-contacted with wheat; "gluten-free" is a regulated term (21 CFR 101.91) | ❌ reject; ask the owner (docs/01 §1.5 rule 6) |
| `sizes[medium].nutrition.calories` | 210 (`estimated`) | 190 (`supplier`) | Supplier Nutrition Facts label + recipe grams attached | ✅ approve, `source` updated |
| `sizes[medium].priceCents` | 575 | 595 | Not in the request | ❌ reject: price changes come from the owner only |

## 🔎 Pre-existing problem found during review
`dietaryTags` contains **`nut-free`** while `mayContain` contains **`tree-nuts`**. A customer filtering
"nut-free" would see an item with a tree-nut cross-contact risk. This is an existing data error, not
part of this proposal. Raise it to the owner and software-architect: either drop `nut-free` here, or
add the business rule "`nut-free` excludes `tree-nuts`/`peanuts` in `allergens` **and** `mayContain`"
to `01-validate-item.mjs` and the build.

## Copy-only changes
- es description: "leche de avena" ✅ matches glossary.

## Result
**Request changes.** Re-submit without the `gluten-free` tag and the price change. Everything else approved.
Validation run: `node knowledge/menu-data-nutrition-steward/examples/01-validate-item.mjs` pattern → schema ✅, business rules ✅.
Never tell the customer an item is "safe"; the allergen footer and FDA link stay as they are.
