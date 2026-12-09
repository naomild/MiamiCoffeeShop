# Example decision note (proposed D8): "nut-free" excludes may-contain nuts

What good looks like: short, dated, one decision, the options considered with their trade-offs,
the consequences, and the exact files that change. Once accepted it goes into `docs/decisions.md`
and the docs it affects are updated in the same change.

- **Status:** Proposed (needs the owner's answer) · **Date:** 2026-12-09 · **Author:** software-architect
- **Context:** `docs/examples/menu.sample.json` tags `iced-oat-lavender-latte` as `nut-free` while its
  `mayContain` lists `tree-nuts`. A customer filtering "nut-free" would see an item with a tree-nut
  cross-contact risk. docs/01 §1.5 rule 5 already treats `mayContain` as excluded by the allergen
  filter, but nothing stops the *tag* from contradicting it.

## Options
| Option | Pros | Cons |
|---|---|---|
| A. Business rule: `nut-free` (and `dairy-free`, `gluten-free`) is invalid if the matching allergen is in `allergens` **or** `mayContain` | Impossible to publish the contradiction; one rule in CI | Fewer items carry the tag (honest) |
| B. Keep tags, show "may contain" next to them | No data change | The tag still says something false; relies on people reading small print |
| C. Drop dietary "-free" tags entirely; filter only by allergens | Simplest truth | Loses a familiar filter |

## Decision (proposed)
**A.** Fix the sample (remove `nut-free` from that item) and add the rule to the business-rule check
that runs after Ajv in `npm run validate:menu`.

## Consequences
- Changes: `docs/examples/menu.sample.json`, `docs/01` §1.5 (new rule 8), the business-rule checker, its tests.
- Reviewers: menu-data-nutrition-steward (data), qa-engineer (tests), bilingual-content-editor (filter label copy).
- High-risk change: alters dietary tags customers rely on → owner approval required.
