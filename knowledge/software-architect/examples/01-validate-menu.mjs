// Example 1: what `npm run validate:menu` should do, and proof that strict mode catches schema mistakes.
// Needs: npm i ajv ajv-formats   Run: node knowledge/software-architect/examples/01-validate-menu.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Ajv2020Module from "ajv/dist/2020.js";
import addFormatsModule from "ajv-formats";

const Ajv2020 = Ajv2020Module.default ?? Ajv2020Module;
const addFormats = addFormatsModule.default ?? addFormatsModule;
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const makeAjv = () => { const a = new Ajv2020({ strict: true, allErrors: true }); addFormats(a); return a; };

// 1. The real schema compiles in strict mode and the sample menu validates.
const validate = makeAjv().compile(read("../../../docs/examples/menu.schema.json"));
const menu = read("../../../docs/examples/menu.sample.json");
assert.ok(validate(menu), JSON.stringify(validate.errors, null, 1));

// 2. Data typos are caught because every object has additionalProperties: false.
const typo = structuredClone(menu);
typo.items[0].sizes[0].pricecents = 175;
assert.equal(validate(typo), false);
assert.ok(validate.errors.some((e) => e.keyword === "additionalProperties" && e.params.additionalProperty === "pricecents"));

// 3. Strict mode catches SCHEMA mistakes that a lax validator would silently ignore.
const compileFails = (schema) => { try { makeAjv().compile(schema); return null; } catch (e) { return e.message; } };
assert.match(compileFails({ type: "object", requird: ["id"] }), /unknown keyword: "requird"/);
assert.match(compileFails({ type: "string", format: "colour" }), /unknown format "colour"/);
assert.match(compileFails({ type: ["string", "number"] }), /use allowUnionTypes/);
assert.match(compileFails({ then: { type: "string" } }), /"then" without "if"/);

// 4. Formats are real checks once ajv-formats is added.
const bad = structuredClone(menu);
bad.updatedAt = "yesterday";
assert.equal(validate(bad), false);
console.log("01-validate-menu: OK (sample menu valid; 4 schema mistakes rejected by strict mode)");
