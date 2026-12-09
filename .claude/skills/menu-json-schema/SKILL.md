---
name: menu-json-schema
description: "Work with data/menu.json and its JSON Schema: fields, integer cents, en/es text, sizes with nutrition, modifiers, allergens math, availability, menuVersion, and Ajv validation."
user-invocable: false
---

# Menu data model and JSON Schema

Sources: `docs/01-use-case-and-menu-data-model.md`, `docs/examples/menu.schema.json`, `docs/examples/menu.sample.json`.

## Key rules
- `schemaVersion: 1`. **Bump `menuVersion` (`YYYY-MM-DD.N`) on every change**, and update `updatedAt`.
- Money is in **integer cents** (`priceCents: 575`). Never use floats.
- All customer text is `{ "en": "...", "es": "..." }`, and **both are required** (names, descriptions, labels, image alt).
- Each item has `sizes[]`, and **each size has its own `priceCents` and `nutrition`** (`calories` required; `caffeineMg`, sugar, etc. optional; `source`: `estimated` | `confirmed` | `supplier`).
- `allergens[]` and `mayContain[]` use only the 9 major allergens: `milk, egg, fish, crustacean-shellfish, tree-nuts, peanuts, wheat, soy, sesame`.
- `dietaryTags[]`: `vegan, vegetarian, gluten-free, dairy-free, nut-free`.
- Modifiers live in shared `modifierGroups[]`. Options have `priceDeltaCents`, `calorieDelta`, `caffeineDeltaMg`, `addsAllergens`, `removesAllergens`.
- `availability.status` (`available` | `sold-out` | `hidden`) is the build-time default. "Sold out today" lives in Blobs, not here.
- Image `src` must match `/images/menu/<slug>.(webp|avif|jpg|jpeg|png)`.
- `additionalProperties: false` everywhere: no extra or misspelled keys.

## Computations (keep the implementations identical in UI, tests and Functions)
- Price = size `priceCents` + Σ selected `priceDeltaCents`. Calories and caffeine are summed the same way.
- Effective allergens = `item.allergens` − Σ `removesAllergens` + Σ `addsAllergens`.

## Business rules beyond the schema (enforced in tests and at Approve)
Unique IDs; every `categoryId`/`modifierGroupId` resolves; price $0.50–$25; calories 0–2,000; season start ≤ end; `milk`/`egg`/`fish`/`crustacean-shellfish` ⇒ not `vegan`; `milk` ⇒ not `dairy-free`; `tree-nuts`/`peanuts` ⇒ not `nut-free`; `wheat` ⇒ not `gluten-free`.

## Validate
`npm run validate:menu` (Ajv 2020, `strict: true`, `allErrors: true`, `ajv-formats`). Fix every error; never loosen the schema to make data pass. Schema changes are deny-listed for the Console and need the software-architect's review.

---
_Roster skill S5. Owner: `software-architect`. Shared by: `mobile-pwa-engineer`, `agent-console-engineer`, `qa-engineer`, `menu-data-nutrition-steward`, `bilingual-content-editor`. Source of truth: `docs/` (see `docs/decisions.md` first)._
