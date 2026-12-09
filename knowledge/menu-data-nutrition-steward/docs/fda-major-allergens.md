# FDA: the 9 major food allergens

Sources (fetched 2026-12-09):
- FDA, Food Allergies: https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies
- FDA, FASTER Act: Sesame Is the Ninth Major Food Allergen: https://www.fda.gov/food/food-allergies/faster-act-sesame-ninth-major-food-allergen
- FDA, Addition of Sesame to the 2022 Food Code: https://www.fda.gov/food/retail-food-industryregulatory-assistance-training/addition-2022-food-code-sesame-added-major-food-allergen

## Key facts
- The **Food Allergen Labeling and Consumer Protection Act (FALCPA, 2004)** named 8 major food allergens: **milk, eggs, fish, Crustacean shellfish, tree nuts, peanuts, wheat and soybeans**.
- The **FASTER Act**, signed **April 23, 2021**, added **sesame** as the 9th major allergen, effective **January 1, 2023**.
- FALCPA labeling rules apply to **packaged** FDA-regulated foods. The FDA Food Code (used by states, including Florida, for retail food inspections) adds sesame and expects allergen awareness in food service.
- The FDA's consumer page explains reactions and advises people with allergies to read labels and ask about ingredients. It is the page we link to; **we never give allergy advice ourselves** (decision D2).

## What this means for MiamiCoffeeShop
- Our schema `allergen` enum is exactly the 9: `milk, egg, fish, crustacean-shellfish, tree-nuts, peanuts, wheat, soy, sesame`.
- Coconut, oat, almond: almond is a tree nut. **Coconut**: FDA removed coconut from its tree-nut guidance list in its 2022/2025 guidance updates; check the current FDA guidance before tagging, and flag it to the owner instead of deciding alone.
- Cross-contact (shared steam wand, blender, tongs) goes in `mayContain`, never omitted.
