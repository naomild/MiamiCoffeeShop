# Ajv strict mode + JSON Schema 2020-12

Sources (fetched 2026-12-09):
- Ajv, Strict mode: https://ajv.js.org/strict-mode.html
- Ajv, Options: https://ajv.js.org/options.html
- Ajv, JSON Schema draft 2020-12 support: https://ajv.js.org/json-schema.html#draft-2020-12
- ajv-formats: https://ajv.js.org/packages/ajv-formats.html
- JSON Schema 2020-12 Core and Validation: https://json-schema.org/specification

## Key facts
- Use `import Ajv2020 from "ajv/dist/2020"` for draft 2020-12 schemas (the default `Ajv` class is draft-07).
- **Strict mode is on by default** (`strict: true` turns every strict option on). It exists to catch schema mistakes that would otherwise be silently ignored:
  - **Unknown keywords** fail compilation (a typo like `"requird"` is an error, not ignored).
  - **Ignored keywords** fail: e.g. `then`/`else` without `if`, `additionalItems` without array `items`, `maxContains` without `contains`.
  - **Unknown formats** throw: add `ajv-formats` for `date`, `date-time`, `uri`, `email`…
  - **`strictTypes`**: union types (`"type": ["string","number"]`) are rejected unless `allowUnionTypes: true`; applicator keywords like `properties`/`required` need a matching `"type": "object"`.
  - **`strictTuples`**: tuple schemas must say `minItems` and `items: false`/`maxItems`.
  - **`strictRequired`** (off by default even in strict): fails when `required` lists a property not defined in `properties`.
- `strictNumbers` (default true): `NaN` and `Infinity` are invalid numbers.
- `allErrors: true` reports every error (good for CI messages); default stops at the first.
- `additionalProperties: false` on every object is what turns typos in **data** (`"pricecents"`) into errors.
- Compile once, reuse the validator function; errors are in `validate.errors` with `instancePath`, `keyword`, `message`.

## What this means for MiamiCoffeeShop
- `npm run validate:menu` = Ajv2020 + `strict: true` + `allErrors: true` + ajv-formats. It runs first in the Netlify build command, so a bad `menu.json` never deploys.
- Rules JSON Schema can't express (category exists, tag vs allergen contradictions, unique ids) live in a business-rule check run right after (see menu-data-nutrition-steward `examples/01-validate-item.mjs`).
