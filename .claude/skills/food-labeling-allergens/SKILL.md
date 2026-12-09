---
name: food-labeling-allergens
description: "Apply FDA menu-labeling rules, the 9 major allergens, cross-contact warnings, nutrient-claim limits and the FDA link-out policy to MiamiCoffeeShop menu data and copy."
user-invocable: false
---

# Food labeling and allergen compliance

Sources: `docs/01-use-case-and-menu-data-model.md` §1.5, decision D2. Not legal advice: flag uncertain cases to the lead.

## Calorie labeling
- The federal menu-labeling rule (21 CFR 101.11) covers chains with **20+ locations** (or voluntary registrants). A single shop isn't covered, but **we follow the format voluntarily**:
  - calories next to every item/size ("190–250 Cal")
  - the statement **"2,000 calories a day is used for general nutrition advice, but calorie needs vary."** (plus the Spanish version)
  - "Additional nutrition information available upon request."
- Values need a **reasonable basis**: keep the recipe and `fdcIds` audit trail.
- **No nutrient-content or health claims** ("low calorie", "sugar-free", "healthy", "light") unless the lead approves: they're regulated (21 CFR 101.10/101.13).

## Allergens
- The 9 major allergens: milk, egg, fish, crustacean shellfish, tree nuts, peanuts, wheat, soy, **sesame** (FASTER Act, effective Jan 1, 2023).
- Every item shows **"Contains: …"** in words, and a separate **"May contain (shared equipment): …"** line for cross-contact (steam wands, blenders, tongs, display case).
- A footer disclaimer in en/es: shared kitchen; we can't guarantee allergen-free; tell your barista.
- **Link out, don't advise (D2):** link to the FDA Food Allergies page https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies. Never answer "is this safe for me?".
- The "exclude allergen" filter also excludes `mayContain` by default.
- "Gluten-free" on a shared-equipment bar is an **open question** (consider "made without gluten ingredients"): flag it, don't decide it.
- Treat any change to `allergens`, `mayContain` or dietary tags as **high-risk**: call it out explicitly in proposals and reviews.

---
_Roster skill S7. Owner: `menu-data-nutrition-steward`. Shared by: `ux-designer-apple-hig`, `qa-engineer`, `bilingual-content-editor`. Source of truth: `docs/` (see `docs/decisions.md` first)._
