# Example: bilingual copy for one menu item (Cortadito)

What good looks like: both languages written for the reader (not word-for-word), the same facts in
both, no health or safety claims, allergen lines that match the data exactly, and alt text that
describes the photo.

| Slot | English | Spanish (Miami / U.S.) | Notes |
|---|---|---|---|
| name | Cortadito | Cortadito | Proper dish name; never translated |
| description | Sweetened Cuban espresso cut with an equal splash of steamed whole milk. | Espresso cubano endulzado con un chorrito igual de leche entera al vapor. | Same facts: sweetened, equal parts, *whole* milk |
| Contains line | Contains: milk | Contiene: leche | Generated from `allergens`; never hand-written |
| May contain line | May contain (shared equipment): tree nuts | Puede contener (equipo compartido): nueces de árbol | Generated from `mayContain`; term from FDA list |
| alt | A small glass of espresso topped with a layer of steamed milk on a saucer. | Un vasito de espresso con una capa de leche al vapor sobre un platito. | Describes what's visible; no "image of" |
| size label | Regular | Regular | |

## Rules applied
- **Glossary** (proposal; there is no glossary in `docs/` yet, so this is an open question for the owner):
  milk → leche · whole milk → leche entera · oat milk → leche de avena · tree nuts → nueces de árbol ·
  peanuts → maní · sesame → ajonjolí · soy → soya · wheat → trigo · egg → huevo ·
  shellfish → mariscos · sold out today → agotado hoy.
  (These match the allergen disclaimer in docs/01 §1.5.)
- **Formality:** docs/01's allergen disclaimer uses *usted* ("informe a su barista"). Until the owner
  decides, keep UI copy neutral (impersonal: "Sin conexión", "Agregar a la pantalla de inicio") and
  use *usted* when addressing the customer directly. Open question: *tú* vs *usted* house style.
- No claims: never "saludable", "bajo en azúcar", "sin alérgenos", "seguro para alérgicos".
- Spanish text is often ~20–30% longer: check that cards wrap and nothing is truncated.
- "Espresso" (not "expreso") is the common spelling on Miami menus; keep it consistent.
