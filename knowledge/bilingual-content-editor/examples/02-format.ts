/**
 * Example 2: one place to format prices, calories, caffeine and times in en / es.
 * Uses es-US + narrowSymbol so prices read "$5.75" in both languages (docs/mdn-intl-numberformat.md).
 * Run: node knowledge/bilingual-content-editor/examples/02-format.ts
 */
import assert from "node:assert/strict";

type Lang = "en" | "es";
const LOCALE: Record<Lang, string> = { en: "en-US", es: "es-US" };

const money = {
  en: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol" }),
  es: new Intl.NumberFormat("es-US", { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol" }),
};
const integer = { en: new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }), es: new Intl.NumberFormat("es-US", { maximumFractionDigits: 0 }) };

export const formatPrice = (cents: number, lang: Lang) => {
  if (!Number.isInteger(cents) || cents < 0) throw new Error(`price must be integer cents, got ${cents}`);
  return money[lang].format(cents / 100);
};

// "kilocalorie" and "milligram" aren't sanctioned Intl units, so the unit words are our own strings.
const UNITS = {
  en: { cal: "cal", caffeine: "mg caffeine", approx: "≈" },
  es: { cal: "cal", caffeine: "mg de cafeína", approx: "≈" },
};
export const formatCalories = (kcal: number, lang: Lang, estimated: boolean) =>
  `${estimated ? UNITS[lang].approx + " " : ""}${integer[lang].format(kcal)} ${UNITS[lang].cal}`;
export const formatCaffeine = (mg: number, lang: Lang) => `${integer[lang].format(mg)} ${UNITS[lang].caffeine}`;

export const formatTime = (d: Date, lang: Lang) =>
  new Intl.DateTimeFormat(LOCALE[lang], { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }).format(d);

/** List of allergens with the language's own conjunction: "milk, wheat, and soy" / "leche, trigo y soya". */
export const formatList = (items: string[], lang: Lang) =>
  new Intl.ListFormat(LOCALE[lang], { style: "long", type: "conjunction" }).format(items);

// ---- self-check (real output from this runtime's ICU) ----
// ICU may use U+00A0 / U+202F (no-break spaces) inside formatted strings; compare with spaces normalized.
const norm = (x: string) => x.replace(/[\u00A0\u202F]/g, " ");
assert.equal(formatPrice(575, "en"), "$5.75");
assert.equal(formatPrice(575, "es"), "$5.75");
assert.equal(formatPrice(1250, "es"), "$12.50");
assert.throws(() => formatPrice(5.75, "en"), /integer cents/);
assert.equal(formatCalories(1200, "en", false), "1,200 cal");
assert.equal(formatCalories(187, "es", true), "≈ 187 cal");
assert.equal(formatCaffeine(127, "es"), "127 mg de cafeína");
const t = new Date("2026-12-09T14:14:00Z");
assert.equal(norm(formatTime(t, "en")), "9:14 AM");
assert.equal(norm(formatTime(t, "es")), "9:14 a.m.");
assert.equal(formatList(["milk", "wheat", "soy"], "en"), "milk, wheat, and soy");
assert.equal(formatList(["leche", "trigo", "soya"], "es"), "leche, trigo y soya");
// Why not plain "es": es-ES would print "5,75 US$" (euro-zone conventions).
assert.equal(norm(new Intl.NumberFormat("es-ES", { style: "currency", currency: "USD" }).format(5.75)), "5,75 US$");
console.log("02-format: OK");
