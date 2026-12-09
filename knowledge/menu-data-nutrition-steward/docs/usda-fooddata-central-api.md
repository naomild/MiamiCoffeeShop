# USDA FoodData Central API

Sources (fetched 2026-12-09):
- FDC API Guide: https://fdc.nal.usda.gov/api-guide
- FDC OpenAPI spec (endpoints, formats): https://fdc.nal.usda.gov/api-spec/fdc_api.html
- FDC API key sign-up: https://fdc.nal.usda.gov/api-key-signup
- api.data.gov developer manual (rate limits, DEMO_KEY): https://api.data.gov/docs/developer-manual
- FDC data documentation (data types): https://fdc.nal.usda.gov/data-documentation

## Key facts
- Base URL: `https://api.nal.usda.gov/fdc/v1/`. Endpoints:
  - `GET /food/{fdcId}` (optional `format=abridged|full`, `nutrients=208,203,...` up to 25)
  - `GET|POST /foods` (up to 20 `fdcIds`)
  - `GET|POST /foods/list` (paged list)
  - `GET|POST /foods/search` (`query`, `dataType`, `pageSize`, `pageNumber`, `sortBy`, `sortOrder`, `brandOwner`)
- In **POST** bodies, `dataType` is an **array** (`["Foundation","SR Legacy"]`); in GET query strings it's comma-separated.
- Auth: an **api.data.gov key** as `api_key=` (query) or the `X-Api-Key` header. Keys posted publicly get deactivated.
- **Rate limit: 1,000 requests per hour per IP** by default; responses carry `X-RateLimit-Limit` and `X-RateLimit-Remaining`. Exceeding it returns **429** and blocks the key for **1 hour**. `DEMO_KEY`: **30 requests/hour, 50/day per IP**.
- Data types: **Foundation**, **SR Legacy**, **Survey (FNDDS)**, **Branded**, Experimental.
- Nutrient amounts for Foundation/SR Legacy are **per 100 g** of food. Branded foods also give `servingSize` + `servingSizeUnit` and `labelNutrients` per serving.
- In the **full** format each `foodNutrients[]` entry has `nutrient: { id, number, name, unitName }` and `amount`. In the **abridged** format the entry is flat: `{ number, name, amount, unitName }`. `foodPortions[]` give `gramWeight` for household measures.
- Nutrient numbers we use: **208** energy kcal (nutrient id 1008), **203** protein, **204** total fat, **205** carbohydrate, **269** total sugars, **307** sodium, **262** caffeine.
- Data is public domain (**CC0**); USDA asks for a citation: "U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, [year]. fdc.nal.usda.gov."

## What this means for MiamiCoffeeShop
- Calls happen only in the staff-only `nutrition-estimate` Function with `FDC_API_KEY` (decision D2). Customers never trigger FDC calls.
- Cache by `fdcId` in the `fdc-cache` Blobs store; read `X-RateLimit-Remaining` and stop at a safe margin.
- Convert per-100 g values with the recipe's grams; milliliters need a density (milk ≈ 1.03 g/mL), which must be written down in the recipe.
- This container's network policy blocks `api.nal.usda.gov`, so `examples/02-fdc-estimate.ts` runs on a fixture shaped like the documented format.
