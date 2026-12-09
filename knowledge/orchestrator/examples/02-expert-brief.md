# Example: a complete brief to one expert

What good looks like: the expert starts with **no** conversation history, so the brief carries the
goal, the context, the exact files, the limits, and the shape of the answer.

---

**To:** menu-data-nutrition-steward

**Goal:** Add three Holiday Specials drinks to `data/menu.json`, all in a new `seasonal-holiday` category,
available 2026-12-01 to 2027-01-06.

**Context you need:**
- Owner's sheet (pasted below) gives names, recipes in grams/mL, sizes and prices.
- software-architect confirmed: no schema change; use `availability.seasonal { startDate, endDate }`.
- bilingual-content-editor is writing the en/es copy in parallel; leave `name`/`description` as
  `"TODO"` placeholders; I'll merge their table.

**Read first:** `docs/decisions.md`, `docs/01-use-case-and-menu-data-model.md` §1.3–1.5,
`docs/examples/menu.schema.json`, your knowledge folder `knowledge/menu-data-nutrition-steward/`.

**You may change:** `data/menu.json` only.

**Do not:** invent prices (use the sheet), call the item "healthy", "low-sugar" or "safe", or remove
existing items.

**Expected output (keep it under 40 lines):**
1. The 3 item objects (JSON).
2. ⚠️ High-risk list: every allergen, `mayContain`, dietary tag, price and calorie value, with its source.
3. Commands you ran and their real output (`npm run validate:menu`).
4. Handoffs: anything another expert must do.

**Done when:** the validator passes, every size has `nutrition.source` and `fdcIds` for estimates,
and the high-risk list is complete.

(Owner's sheet follows…)
