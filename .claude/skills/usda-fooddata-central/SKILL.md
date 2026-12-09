---
name: usda-fooddata-central
description: "Estimate calories and nutrients for recipes with the USDA FoodData Central API from the staff-only Netlify Function, store results in menu.json as 'estimated', and respect rate limits."
user-invocable: false
---

# USDA FoodData Central nutrition estimates

Sources: `docs/01-use-case-and-menu-data-model.md` §1.4, decision D2, https://fdc.nal.usda.gov/api-guide

## Rules (decision D2)
- FDC is called **only from the staff-only `nutrition-estimate` Netlify Function**, using the `FDC_API_KEY` env var, which only Functions read. **Never for customers, never from the browser.**
- Results are written into `data/menu.json` with `"source": "estimated"` and the `fdcIds` used. Staff later switch it to `confirmed` or `supplier`.

## API
- `GET https://api.nal.usda.gov/fdc/v1/foods/search?query=<q>&dataType=Foundation,SR%20Legacy,Branded&pageSize=5&api_key=…`
- `GET /fdc/v1/food/{fdcId}`, or `POST /fdc/v1/foods` with up to 20 IDs.
- Default limit: **1,000 requests/hour per IP**; going over blocks the key for 1 hour. Read `X-RateLimit-Remaining`. Cache lookups in the Blobs `fdc-cache` store by `fdcId`. `DEMO_KEY` is only for local experiments.
- Nutrient numbers (verify against a live response): energy kcal `208`, protein `203`, fat `204`, carbs `205`, total sugars `269`, sodium `307`, caffeine `262`.

## Estimating a recipe
1. Recipe = ingredients with grams or ml (espresso, milk, syrup, ice…). Convert ml to g with a density (milk ≈ 1.03).
2. Prefer Foundation or SR Legacy for generic ingredients, and Branded for the shop's actual products. Use the supplier label for syrups when available (`source: supplier`).
3. Scale per-100 g values to the amounts, sum them, and round (whole kcal and mg, 1 g for sugar).
4. Estimate each size separately. Modifiers get `calorieDelta` and `caffeineDeltaMg`.
5. Record the recipe assumptions in the proposal summary, so reviewers can check them.

Caffeine varies naturally; present it as approximate ("≈").

---
_Roster skill S6. Owner: `menu-data-nutrition-steward`. Shared by: `agent-console-engineer`, `netlify-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
