# 1. Use case and menu data model

**Goal:** Miami Coffee Shop Menu is a digital menu people can install on their phone. Customers can browse drinks, food and seasonal specials. For each size they see the price, calories, caffeine, allergens and dietary tags. They can also see how milk and add-on choices change the price and calories, and whether an item is sold out today. The menu is searchable, can be filtered (for example, *dairy-free drinks under 200 calories*), and is available in English and Spanish.

This document covers:

- the user stories
- the data model (`data/menu.json` plus a JSON Schema)
- how nutrition values are estimated with USDA FoodData Central
- what the FDA requires about calories and allergens
- how prices and sales tax are displayed

The sample files are:

- [`examples/menu.schema.json`](examples/menu.schema.json): JSON Schema (draft 2020-12)
- [`examples/menu.sample.json`](examples/menu.sample.json): a sample menu that validates against the schema (checked with Ajv in strict mode)

---

## 1.1 Users and user stories

| Who | Story |
|---|---|
| Customer in line | "Show me the menu fast on café Wi-Fi, even if the connection drops." |
| Customer with an allergy | "Tell me clearly which items contain milk, tree nuts or sesame, and what *may* contain them." |
| Calorie- or caffeine-conscious customer | "Show calories and caffeine for each size, and update them when I switch to oat milk or add a shot." |
| Spanish-speaking customer | "Show the whole menu in Spanish, including the allergen warnings." |
| Barista or manager | "Mark the guava pastelitos sold out in two taps, with no redeploy." |
| Owner | "Ask an agent to add a seasonal drink, review the change, and publish it with one Approve click." |

The only customer-facing calculations are **search**, **filters** and **"your build"**: base size plus the selected modifiers gives the price and calories. The app is a menu, not an ordering system. Online ordering or payments would be a separate project, with PCI scope.

---

## 1.2 Fields a coffee shop menu needs

| Field | Why | Notes |
|---|---|---|
| `id` (slug) | Stable key for URLs, diffs and agent edits | `cafe-con-leche` |
| `categoryId` | Navigation and filters | espresso, cold, food, seasonal |
| `name`, `description` | Display | `{ en, es }` objects. **Both languages are required by the schema**, so a translation can't be forgotten. |
| `image.src`, `image.alt` | Photo and accessibility | Alt text in both languages; `width`/`height` prevent layout shift |
| `temperature` | Filter (hot/iced) | |
| `sizes[]` | Price **and** nutrition vary by size | Each size has `priceCents` and its own `nutrition` block |
| `nutrition.calories` | Required on every size | Integer kcal |
| `nutrition.caffeineMg` | Important for coffee | Optional for food |
| `nutrition.sugarG`, `addedSugarG`, fat, carbs, protein, sodium | "More nutrition info" panel | Optional |
| `nutrition.source` | `estimated` / `confirmed` / `supplier` | Shows "≈ estimated" in the UI until staff confirm the value |
| `allergens[]` | Contains, by default | Limited to the **9 major allergens** (see 1.5) |
| `mayContain[]` | Cross-contact risk | Shared steam wands, blenders, tongs, display case |
| `dietaryTags[]` | Filters | vegan, vegetarian, gluten-free, dairy-free, nut-free |
| `modifierGroupIds[]` → `modifierGroups[].options[]` | Milk and add-ons | Each option has `priceDeltaCents`, `calorieDelta`, `caffeineDeltaMg`, `addsAllergens`, `removesAllergens` |
| `availability.status` | available / sold-out / hidden | The **build-time default**. The "sold out today" override comes from Netlify Blobs at runtime ([03-architecture.md](03-architecture.md)). |
| `availability.seasonal` | Start and end dates for specials | The client hides an item outside its window |
| `availability.daysOfWeek` | Weekend-only items, etc. | |
| `menuVersion`, `updatedAt` | Cache busting and audit | The service worker refreshes its caches when `menuVersion` changes |
| `taxDisplay` | Shows whether prices include tax | See 1.7 |

**Design decisions**

- **Money is stored in integer cents** (`priceCents: 575`), never floats, so prices aren't affected by floating-point rounding. Format it with `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })`, or with `es-US` for Spanish.
- **Translations are inline (`{ en, es }`)** instead of in separate locale files. An agent or staff edit then changes both languages in one diff, and the schema rejects a missing language.
- **Modifiers are shared groups** (`milk`, `extras`) that items reference by ID, so oat milk is priced in one place.
- **Allergens are computed, not hand-typed per combination.** The effective allergens are `item.allergens − removesAllergens + addsAllergens` for the chosen options. Example: café con leche + almond milk → remove `milk`, add `tree-nuts`. Write unit tests for this ([05](05-testing-and-accessibility.md)).
- **Dietary tags describe the default build.** When a modifier changes them (adding whipped cream to a vegan drink), the UI must recompute or warn. The simplest rule: show *"Customizations may change dietary tags and allergens"* next to the builder, and recompute `dairy-free` and `nut-free` from the effective allergens.
- `additionalProperties: false` is set everywhere, so a typo such as `calroies` fails validation instead of being silently ignored.

The full schema is in [`examples/menu.schema.json`](examples/menu.schema.json). Here is an abridged item from [`examples/menu.sample.json`](examples/menu.sample.json):

```json
{
  "id": "iced-oat-lavender-latte",
  "categoryId": "seasonal",
  "name": { "en": "Iced Oat Milk Lavender Latte", "es": "Latte Helado de Lavanda con Leche de Avena" },
  "description": { "en": "Espresso, house lavender syrup and oat milk over ice.", "es": "Espresso, sirope de lavanda de la casa y leche de avena con hielo." },
  "temperature": "iced",
  "sizes": [
    { "id": "medium", "label": { "en": "Medium (16 oz)", "es": "Mediano (16 oz)" }, "volumeOz": 16, "priceCents": 575,
      "nutrition": { "calories": 210, "caffeineMg": 128, "sugarG": 24, "addedSugarG": 18, "source": "estimated" } }
  ],
  "allergens": [],
  "mayContain": ["milk", "tree-nuts"],
  "dietaryTags": ["vegan", "vegetarian", "dairy-free", "nut-free"],
  "modifierGroupIds": ["extras"],
  "availability": { "status": "available", "seasonal": { "startDate": "2026-12-01", "endDate": "2027-02-28" } }
}
```

> The nutrition numbers in the sample are **placeholders** that show the data's shape. They are not real values for these recipes.

---

## 1.3 Search and filters (client-side)

The whole menu is small (tens to low hundreds of items), so **search and filtering run entirely in the browser** on the cached `menu.json`. They need no server and work offline.

- **Text search:** match on `name[lang]`, `description[lang]` and category name. Ignore case and accents (`"cafe"` should match `"Café"`) with `str.normalize('NFD').replace(/\p{Diacritic}/gu, '')`, and search both languages so "leche" works in English mode too.
- **Facet filters:** category, temperature, dietary tags (AND), *exclude allergens* (for example, hide anything containing or possibly containing sesame), max calories, caffeine (none / low / regular), available now.
- **Natural-language filter** ("dairy-free drinks under 200 calories"): parse it locally with a small rule-based parser (keywords such as *dairy-free*, *vegan*, *under N calories*, *sin lactosa*, *menos de N calorías*) into the same facet state. This is deterministic, free and works offline. Don't call an LLM for this on the customer side, because it would add cost, latency and an abuse surface.
- **Which size counts for calorie filters:** use the **smallest size** ("from 190 cal") and show the range on the card.

---

## 1.4 Nutrition estimates from USDA FoodData Central

**Source:** [FoodData Central API Guide](https://fdc.nal.usda.gov/api-guide)

- **Key:** free from api.data.gov ([sign-up](https://fdc.nal.usda.gov/api-key-signup)). Store it as the Netlify environment variable `FDC_API_KEY`. Only Functions read it, never the build or the browser. (On the Free plan Netlify can't scope variables to Functions; see the open questions in [decisions.md](decisions.md).)
- **Rate limit:** the default is **1,000 requests per hour per IP address**. Going over blocks the key for one hour ([API guide](https://fdc.nal.usda.gov/api-guide)). `DEMO_KEY` has much lower limits ([api.data.gov developer manual](https://api.data.gov/docs/developer-manual)), so don't use it in production. Every response includes `X-RateLimit-Limit` and `X-RateLimit-Remaining` headers.
- **Endpoints:**
  - `GET /fdc/v1/foods/search?query=oat%20milk&dataType=Foundation,SR%20Legacy,Branded&pageSize=5`
  - `GET /fdc/v1/food/{fdcId}` (or `POST /fdc/v1/foods` with up to 20 IDs)
- **Useful nutrient numbers** (`nutrient.number` in FDC responses; check them against a live response when implementing): Energy kcal `208` (nutrient id 1008), Protein `203`, Total fat `204`, Carbohydrate `205`, Total sugars `269`, Sodium `307`, Caffeine `262`.

**Estimation workflow** (staff only, behind the password gate):

1. Staff (or an agent) enter a recipe: ingredients with grams or ml, for example 36 g espresso, 240 ml oat milk, 15 ml lavender syrup.
2. The Netlify Function `nutrition-estimate` searches FDC for each ingredient. It prefers **Foundation** and **SR Legacy** data for generic ingredients (milk, sugar, espresso) and **Branded** data when the shop uses a specific product (the oat milk brand).
3. It scales each nutrient per 100 g to the recipe amount, sums the values, rounds them (whole kcal, sugar to 1 g), and stores the result in `menu.json` with `"source": "estimated"` and the `fdcIds` used, as an audit trail.
4. The UI shows estimated values with an "≈" and a note: *"Estimated from USDA FoodData Central; may vary."*
5. When a manager checks the recipe (or gets supplier data), they change `source` to `confirmed` or `supplier` through the normal Approve flow.

Things to watch:

- **Syrups and branded sauces** are often missing or vary a lot in FDC. Prefer the supplier's Nutrition Facts label (`"source": "supplier"`).
- **Caffeine varies naturally** by bean, grind and shot. The FDC value for brewed espresso is per 100 g. A Cuban-style double shot is roughly 60–130 mg, so present caffeine as approximate.
- Cache FDC lookups in Netlify Blobs (`fdc-cache` store, keyed by `fdcId`) so you stay well under the hourly limit.
- The FDA says the nutrient values for menu labeling must have a **reasonable basis**, and lists nutrient databases (such as USDA data) among acceptable methods. A database estimate is fine as a starting point, but keep the audit trail (`fdcIds`, recipe amounts).

---

## 1.5 What the FDA requires

### Calorie labeling: chains vs. a single shop

- The federal **menu labeling rule** (21 CFR 101.11, compliance since May 7, 2018) applies to restaurants and similar retail food establishments that are **part of a chain with 20 or more locations** doing business under the same name and offering substantially the same menu items. It also applies to businesses that **voluntarily register** with the FDA to be covered ([FDA: Menu Labeling Requirements](https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/menu-labeling-requirements)).
- **A single independent Miami coffee shop is not covered** unless it voluntarily registers. Showing calories is therefore **voluntary**, but it should still be accurate.
- If the shop is ever covered (or registers), covered menus and menu boards must:
  - show **calories next to each standard menu item's name or price**, with "Calories" or "Cal". Items with sizes and flavor variants show ranges or per-option values.
  - show the statement: **"2,000 calories a day is used for general nutrition advice, but calorie needs vary."** It goes at the bottom of each menu page or menu board, or next to the header.
  - show a statement that **additional written nutrition information is available upon request**, and provide it: total calories, calories from fat, total fat, saturated fat, trans fat, cholesterol, sodium, total carbohydrates, fiber, sugars and protein.
  - be able to show a **reasonable basis** for the values.

  An online or app menu used for ordering counts as a "menu".
- **Recommendation:** the shop isn't required to, but **follow the chain rule's format anyway**. Show calories on every card in the form "190–250 Cal", show the 2,000-calorie statement in the menu footer in both languages, and add a "Full nutrition info" panel. This is good practice, makes future growth easier, and is what customers expect from chains.

  > EN: *2,000 calories a day is used for general nutrition advice, but calorie needs vary. Additional nutrition information available upon request.*
  > ES: *Para recomendaciones nutricionales generales se usa una dieta de 2,000 calorías diarias, pero las necesidades calóricas varían. Información nutricional adicional disponible a petición.*

  Have the Spanish wording reviewed by a native speaker. The FDA rule specifies only the English text.
- **Nutrient content claims:** words such as *"low calorie"*, *"sugar-free"*, *"healthy"* or *"light"* on a restaurant menu are regulated claims and need a reasonable basis (21 CFR 101.10 and 101.13). Have agents avoid them, and let the factual numbers speak for themselves. Put that rule in the agent prompts.
- **Caffeine context (optional):** the FDA cites **400 mg a day** as an amount not generally associated with negative effects for healthy adults ([FDA: Spilling the Beans](https://www.fda.gov/consumers/consumer-updates/spilling-beans-how-much-caffeine-too-much)). A small "≈ mg caffeine" label is useful. Don't give medical advice.

### Allergens

- The **9 major food allergens** under U.S. law are **milk, eggs, fish, crustacean shellfish, tree nuts, peanuts, wheat, soybeans and sesame**. Sesame was added by the FASTER Act (signed April 23, 2021, effective **January 1, 2023**) ([FDA: Food Allergies](https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies); [FDA: FASTER Act](https://www.fda.gov/food/food-allergies/faster-act-sesame-ninth-major-food-allergen); [FDA Food Code 2022 addition](https://www.fda.gov/food/retail-food-industryregulatory-assistance-training/addition-2022-food-code-sesame-added-major-food-allergen)).
- **FALCPA package labeling** applies to packaged foods. **Federal menu labeling does not require allergen labeling on restaurant menus.** The FDA **Food Code**, which Florida adopts for food service inspections, expects the person in charge to know about allergens, and it encourages allergen awareness and notifying customers. Whatever you choose to show must be **accurate**, because customers will rely on it.

**How to show allergens responsibly in the app:**

1. Show a **"Contains:"** line on every item card, in words (`Contains: milk, wheat, egg`). Icons are optional extras, never the only signal ([05-testing-and-accessibility.md](05-testing-and-accessibility.md)).
2. Show a separate **"May contain (shared equipment):"** line for `mayContain`. Coffee bars share steam wands, blenders, pitchers and pastry tongs, so milk and tree-nut cross-contact is common. Don't hide this.
3. Show a **footer disclaimer** in both languages, linked from every card:
   > EN: *Our drinks and food are prepared in a shared kitchen and bar where milk, egg, wheat, soy, tree nuts, peanuts, sesame, fish and shellfish may be present. We cannot guarantee any item is allergen-free. Please tell your barista about any allergy before ordering.*
   > ES: *Nuestras bebidas y alimentos se preparan en una cocina y barra compartidas donde puede haber leche, huevo, trigo, soya, nueces de árbol, maní, ajonjolí, pescado y mariscos. No podemos garantizar que ningún producto esté libre de alérgenos. Por favor, informe a su barista sobre cualquier alergia antes de ordenar.*
4. **Link out; don't advise** ([decisions D2](decisions.md)). The allergen footer and every "Contains" line link to the FDA's **Food Allergies** page (https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies), labeled "Learn about food allergies (FDA)" / "Información sobre alergias alimentarias (FDA)". The app never answers "is this safe for me?". Agents and UI copy send people to their barista and the FDA page.
5. **"Allergen-free" means "not an ingredient"**, not "safe for anaphylaxis". The *exclude allergen* filter must also exclude `mayContain` by default, with an opt-in toggle: *"Include items that may contain…"*.
6. **Gluten-free** is a regulated term for packaged food (21 CFR 101.91, under 20 ppm gluten). For a café with shared equipment, consider labeling it **"made without gluten ingredients"** in the UI while keeping the tag ID `gluten-free` for filtering. Let the owner decide; the agents should flag it.
7. **Only staff-approved changes can change allergen data.** Agents may propose changes, but the approval screen highlights allergen diffs in a separate warning box ([04](04-agent-console-and-security.md)).

---

## 1.6 Prices in USD

- Store integer cents and display with `Intl.NumberFormat` (`$5.75`). Spanish UI: `es-US` gives `US$5.75` or `$5.75` depending on the engine. Pin `currencyDisplay: 'narrowSymbol'` so both languages show `$5.75`.
- The "your build" line shows `base size price + Σ priceDeltaCents` and `base calories + Σ calorieDelta`. Example: *Large café con leche + oat milk + extra shot = $6.70 · 245 Cal*.

## 1.7 Sales tax: decision

- **Rate:** Florida's state sales tax is 6%. Miami-Dade County adds a 1% discretionary sales surtax, for a **combined 7%** on taxable sales, which include prepared food and drinks served by a coffee shop ([Avalara: Miami-Dade rates](https://www.avalara.com/taxrates/en/state-rates/florida/counties/miami-dade-county.html); [SalesTaxHandbook: Miami-Dade](https://www.salestaxhandbook.com/florida/rates/miami-dade-county)). Some sources mention a separate 2% food and beverage surtax at establishments licensed to sell alcohol. It doesn't apply to a coffee shop without a liquor license, but **confirm with the Florida Department of Revenue or the shop's accountant**.
- **Decision: show prices before tax** (`pricesIncludeTax: false`) and say so in the footer: *"Prices do not include 7% sales tax / Los precios no incluyen el 7% de impuesto sobre las ventas."* Reasons:
  1. It matches the shop's register receipt and what U.S. customers expect.
  2. Prices stay round (`$5.75`, not `$6.15`).
  3. Florida lets dealers advertise tax-included prices only under specific conditions. Showing pre-tax prices avoids that question.
- The rate lives in `taxDisplay.ratePercent`, so a rate change is a one-line, schema-validated edit. The app does **not** calculate tax totals, because it isn't a checkout.

---

## 1.8 Sources

- USDA FoodData Central API Guide: https://fdc.nal.usda.gov/api-guide
- api.data.gov developer manual (rate limits, DEMO_KEY): https://api.data.gov/docs/developer-manual
- FDA, Menu Labeling Requirements: https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/menu-labeling-requirements
- FDA, Food Allergies (9 major allergens): https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies
- FDA, The FASTER Act: Sesame Is the Ninth Major Food Allergen: https://www.fda.gov/food/food-allergies/faster-act-sesame-ninth-major-food-allergen
- FDA, 2022 Food Code addition (sesame, effective Jan 1, 2023): https://www.fda.gov/food/retail-food-industryregulatory-assistance-training/addition-2022-food-code-sesame-added-major-food-allergen
- FDA, Spilling the Beans: How Much Caffeine Is Too Much?: https://www.fda.gov/consumers/consumer-updates/spilling-beans-how-much-caffeine-too-much
- eCFR 21 CFR 101.11 (menu labeling), 101.10 and 101.13 (claims), 101.91 (gluten-free): https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101
- Avalara, Miami-Dade County sales tax: https://www.avalara.com/taxrates/en/state-rates/florida/counties/miami-dade-county.html
- SalesTaxHandbook, Miami-Dade County: https://www.salestaxhandbook.com/florida/rates/miami-dade-county
- Florida Department of Revenue, Sales and Use Tax: https://floridarevenue.com/taxes/taxesfees/Pages/sales_tax.aspx
- JSON Schema 2020-12: https://json-schema.org/draft/2020-12
