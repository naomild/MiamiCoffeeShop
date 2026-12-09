/**
 * Example 2: estimate one size's nutrition from a recipe + FDC per-100 g values
 * (docs/usda-fooddata-central-api.md, docs/01 §1.4).
 *
 * What good looks like:
 *  - recipe amounts in grams, with any mL→g density written down
 *  - per-100 g × grams / 100, summed, then rounded once at the end
 *  - added sugar tracked separately (only the sugar we add)
 *  - result carries source "estimated" + the fdcIds used (audit trail)
 *  - missing nutrient = error, not silently 0
 * Run: node knowledge/menu-data-nutrition-steward/examples/02-fdc-estimate.ts
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

type FdcFood = { fdcId: number; description: string; foodNutrients: { nutrient: { number: string; unitName: string }; amount: number }[] };
type Line = { fdcId: number; grams: number; addedSugar?: boolean; note?: string };

const N = { kcal: "208", protein: "203", fat: "204", carbs: "205", sugars: "269", sodium: "307", caffeine: "262" } as const;

function per100(food: FdcFood, number: string): number {
  const hit = food.foodNutrients.find((n) => n.nutrient.number === number);
  if (!hit) throw new Error(`FDC ${food.fdcId} has no nutrient ${number}: get a supplier label instead`);
  return hit.amount;
}

export function estimate(recipe: Line[], foods: Map<number, FdcFood>) {
  const sum = { kcal: 0, protein: 0, fat: 0, carbs: 0, sugars: 0, sodium: 0, caffeine: 0, addedSugar: 0 };
  for (const line of recipe) {
    const food = foods.get(line.fdcId);
    if (!food) throw new Error(`unknown fdcId ${line.fdcId}`);
    for (const [k, num] of Object.entries(N)) sum[k as keyof typeof N] += (per100(food, num) * line.grams) / 100;
    if (line.addedSugar) sum.addedSugar += (per100(food, N.sugars) * line.grams) / 100;
  }
  const r1 = (x: number) => Math.round(x * 10) / 10;
  return {
    calories: Math.round(sum.kcal),
    caffeineMg: Math.round(sum.caffeine),
    sugarG: Math.round(sum.sugars),          // whole grams for display
    addedSugarG: Math.round(sum.addedSugar),
    totalFatG: r1(sum.fat),
    carbsG: r1(sum.carbs),
    proteinG: r1(sum.protein),
    sodiumMg: Math.round(sum.sodium),
    source: "estimated" as const,
    fdcIds: [...new Set(recipe.map((l) => l.fdcId))].sort((a, b) => a - b),
  };
}

// ---- self-check with real FDC values (fdc-fixture.json) ----
const fixture = JSON.parse(readFileSync(new URL("./fdc-fixture.json", import.meta.url), "utf8"));
const foods = new Map<number, FdcFood>(fixture.foods.map((f: FdcFood) => [f.fdcId, f]));
const MILK_DENSITY = 1.03; // g/mL, whole milk; written down so the estimate can be audited

// Café con leche, 12 oz: 2 shots espresso (60 g), 240 mL whole milk, 2 tsp sugar (8 g).
const cafeConLeche12: Line[] = [
  { fdcId: 171891, grams: 60, note: "double shot" },
  { fdcId: 171265, grams: 240 * MILK_DENSITY, note: "240 mL whole milk" },
  { fdcId: 169655, grams: 8, addedSugar: true, note: "2 tsp sugar" },
];
const est = estimate(cafeConLeche12, foods);
// 60×0.09 + 247.2×0.61 + 8×3.87 = 5.4 + 150.8 + 31.0 = 187.2 kcal
assert.equal(est.calories, 187);
assert.equal(est.caffeineMg, 127);   // 60 g × 212 mg/100 g
assert.equal(est.addedSugarG, 8);
assert.equal(est.sugarG, 20);        // 12.5 g lactose + 8.0 g added
assert.deepEqual(est.fdcIds, [169655, 171265, 171891]);
assert.equal(est.source, "estimated");
assert.throws(() => estimate([{ fdcId: 1, grams: 10 }], foods), /unknown fdcId/);
console.log("02-fdc-estimate: OK", JSON.stringify(est));
