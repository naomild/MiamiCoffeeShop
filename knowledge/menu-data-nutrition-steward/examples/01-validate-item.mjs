// Example 1: add an item the safe way — schema (Ajv strict, draft 2020-12) + business rules.
// Needs: npm i ajv ajv-formats   Run: node knowledge/menu-data-nutrition-steward/examples/01-validate-item.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Ajv2020Module from "ajv/dist/2020.js";
import addFormatsModule from "ajv-formats";

const Ajv2020 = Ajv2020Module.default ?? Ajv2020Module;
const addFormats = addFormatsModule.default ?? addFormatsModule;
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const schema = read("../../../docs/examples/menu.schema.json");
const menu = read("../../../docs/examples/menu.sample.json");
const item = read("./01-new-item.json");

const ajv = new Ajv2020({ strict: true, allErrors: true });
addFormats(ajv);
const validate = ajv.compile(schema);

/** Rules JSON Schema can't express. Each returns a message or null. */
export function businessRuleErrors(m) {
  const errs = [];
  const cats = new Set(m.categories.map((c) => c.id));
  const groups = new Set(m.modifierGroups.map((g) => g.id));
  const seen = new Set();
  for (const it of m.items) {
    if (seen.has(it.id)) errs.push(`${it.id}: duplicate id`);
    seen.add(it.id);
    if (!cats.has(it.categoryId)) errs.push(`${it.id}: unknown category ${it.categoryId}`);
    for (const g of it.modifierGroupIds ?? []) if (!groups.has(g)) errs.push(`${it.id}: unknown modifier group ${g}`);
    const tags = new Set(it.dietaryTags), all = new Set(it.allergens);
    if (tags.has("dairy-free") && all.has("milk")) errs.push(`${it.id}: dairy-free but contains milk`);
    if (tags.has("vegan") && ["milk", "egg", "fish", "crustacean-shellfish"].some((a) => all.has(a))) errs.push(`${it.id}: vegan but contains an animal allergen`);
    if (tags.has("nut-free") && (all.has("tree-nuts") || all.has("peanuts"))) errs.push(`${it.id}: nut-free but contains nuts`);
    if (tags.has("gluten-free") && all.has("wheat")) errs.push(`${it.id}: gluten-free but contains wheat`);
    for (const a of it.mayContain ?? []) if (all.has(a)) errs.push(`${it.id}: ${a} is in both allergens and mayContain`);
    for (const s of it.sizes) if ((s.nutrition.addedSugarG ?? 0) > (s.nutrition.sugarG ?? Infinity)) errs.push(`${it.id}/${s.id}: added sugar > total sugar`);
  }
  return errs;
}

const next = { ...menu, menuVersion: "2026-12-09.2", items: [...menu.items, item] };
assert.ok(validate(next), JSON.stringify(validate.errors, null, 1));
assert.deepEqual(businessRuleErrors(next), []);

// The checks catch the mistakes we care about:
const bad = structuredClone(item);
bad.sizes[0].priceCents = 2.75;                // dollars instead of integer cents
assert.equal(validate({ ...menu, items: [bad] }), false);
assert.ok(validate.errors.some((e) => e.instancePath.endsWith("/priceCents") && e.keyword === "type"));

const bad2 = structuredClone(item);
bad2.allergens = ["dairy"];                     // not one of the 9 major allergens' ids
assert.equal(validate({ ...menu, items: [bad2] }), false);

const bad3 = structuredClone(item);
bad3.dietaryTags.push("dairy-free");            // contradicts allergens: ["milk"]
bad3.id = "cortadito-2";
assert.deepEqual(businessRuleErrors({ ...menu, items: [bad3] }), ["cortadito-2: dairy-free but contains milk"]);

const bad4 = structuredClone(item);
bad4.description.es = undefined;                // every text needs en AND es
assert.equal(validate({ ...menu, items: [JSON.parse(JSON.stringify(bad4))] }), false);
console.log("01-validate-item: OK");
