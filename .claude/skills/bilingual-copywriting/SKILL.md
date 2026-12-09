---
name: bilingual-copywriting
description: "Write and review MiamiCoffeeShop copy in English and Miami/U.S. Spanish: item names and descriptions, allergen and calorie statements, alt text, UI microcopy, consistent terminology."
user-invocable: false
---

# English and Spanish copywriting

## Voice
Warm, local, concise. Miami Cuban café culture is welcome (cafecito, colada, pastelito), never caricatured. Use U.S. Spanish that Miami customers read naturally; avoid Spain-only terms (for example, use "jugo", not "zumo").

## Glossary (keep consistent; extend in `src/i18n/glossary.md`)
| English | Español |
|---|---|
| Contains | Contiene |
| May contain (shared equipment) | Puede contener (equipo compartido) |
| Sold out today | Agotado hoy |
| Oat milk / Almond milk / Whole milk | Leche de avena / Leche de almendra / Leche entera |
| Extra shot | Shot extra |
| Calories (Cal) | Calorías (Cal) |
| Estimated | Estimado |
| Learn about food allergies (FDA) | Información sobre alergias alimentarias (FDA) |
| Prices do not include 7% sales tax | Los precios no incluyen el 7% de impuesto sobre las ventas |

Allergen names in Spanish: leche, huevo, pescado, mariscos crustáceos, nueces de árbol, maní, trigo, soya, ajonjolí.

## Rules
- Item descriptions: one sentence, ingredients first, no health or nutrient claims ("healthy", "low calorie", "sugar-free"). These are regulated; see the food-labeling-allergens skill.
- Alt text: what you'd see (vessel, color, hot or iced, toppings), with no "image of".
- Safety texts (allergen disclaimer, 2,000-calorie statement) follow `docs/01` §1.5 exactly. Changes need the menu-data steward's review, and native-speaker review is an open question in `docs/decisions.md`.
- Never machine-translate silently: when unsure of a term, flag it in the proposal summary.

---
_Roster skill S17. Owner: `bilingual-content-editor`. Shared by: `ux-designer-apple-hig`, `menu-data-nutrition-steward`. Source of truth: `docs/` (see `docs/decisions.md` first)._
