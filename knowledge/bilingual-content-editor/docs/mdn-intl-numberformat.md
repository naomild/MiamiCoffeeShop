# MDN: Intl.NumberFormat and Intl.DateTimeFormat

Sources (fetched 2026-12-09):
- MDN, Intl.NumberFormat() constructor: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat
- MDN, Intl.DateTimeFormat: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat
- ECMA-402, sanctioned unit identifiers: https://tc39.es/ecma402/#table-sanctioned-single-unit-identifiers

## Key facts
- `new Intl.NumberFormat(locale, { style: "currency", currency: "USD", currencyDisplay })`:
  - `currency` is **required** with `style: "currency"`.
  - `currencyDisplay`: `"symbol"` (default), `"narrowSymbol"`, `"code"`, `"name"`.
- `style: "unit"` accepts only **sanctioned unit identifiers** (e.g. `gram`, `milliliter`, `fluid-ounce`, `percent`). `milligram` and `kilocalorie` are **not** sanctioned and throw `RangeError`.
- Create formatters once and reuse them; constructing one is relatively expensive.
- Output depends on the ICU data in the runtime. **Test real output; don't assume.**
- ICU often inserts **no-break spaces** (U+00A0, U+202F), e.g. `5,75\u00A0US$`. Tests that compare strings must normalize them.

## Observed output (Node 22, ICU 78.3, run 2026-12-09)
| Locale | `symbol` | `narrowSymbol` | 1234.5 | 7% |
|---|---|---|---|---|
| en-US | `$5.75` | `$5.75` | `1,234.5` | `7%` |
| **es-US** | `$5.75` | `$5.75` | `1,234.5` | `7%` |
| es-ES | `5,75 US$` | `5,75 $` | `1234,5` | `7 %` |
| es-419 | `USD 5.75` | `$5.75` | `1,234.5` | `7%` |

Times: `es-US` → `9:14 a.m.`, `en-US` → `9:14 AM` (America/New_York).

## What this means for MiamiCoffeeShop
- Format with **`es-US`** (not `es` or `es-ES`) and **`currencyDisplay: "narrowSymbol"`** so prices read `$5.75` in both languages, as docs/01 §1.6 says. A browser that falls back from `es-US` to `es` could otherwise show `5,75 US$`.
- Store integer cents; divide by 100 only when formatting.
- Calories and caffeine: format the number with `Intl.NumberFormat`, then add our own translated unit ("cal", "mg de cafeína"), because `kilocalorie`/`milligram` aren't sanctioned units.
