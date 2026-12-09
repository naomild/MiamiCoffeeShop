// Checks every text/background token pair in 01-glass-tokens.css against WCAG 2.x / HIG minimums,
// in light and dark, including text on glass over the worst-case backdrop (pure white and pure black).
// Run: node knowledge/ui-designer-apple-liquid-glass/examples/02-contrast-check.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("./01-glass-tokens.css", import.meta.url), "utf8");
const block = (marker) => {
  const start = css.indexOf(":root {", css.indexOf(marker));
  return Object.fromEntries([...css.slice(start, css.indexOf("}", start)).matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
};
const light = block("/* @light */");
const dark = { ...light, ...block("/* @dark */") };

const parse = (c) => {
  let m = c.match(/^#([0-9a-f]{6})$/i);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).concat(1);
  m = c.match(/^rgba?\(([^)]+)\)$/);
  if (m) { const [r, g, b, a = "1"] = m[1].split(",").map((s) => s.trim()); return [+r, +g, +b, +a]; }
  throw new Error(`can't parse color ${c}`);
};
const over = ([r, g, b, a], [R, G, B]) => [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a), 1];
const lum = ([r, g, b]) => {
  const ch = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
};
export const ratio = (fg, bg) => { const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); };

// Sanity check against known values: black on white is 21:1, #767676 on white is ~4.54:1.
assert.equal(ratio([0, 0, 0], [255, 255, 255]).toFixed(1), "21.0");
assert.equal(ratio(parse("#767676"), [255, 255, 255]).toFixed(2), "4.54");

const WHITE = [255, 255, 255], BLACK = [0, 0, 0];
const rows = [];
for (const [mode, t] of [["light", light], ["dark", dark]]) {
  const bg = parse(t["--color-bg"]), surface = parse(t["--color-surface"]);
  const glassWorst = [over(parse(t["--glass-fill"]), WHITE), over(parse(t["--glass-fill"]), BLACK)];
  const checks = [
    ["text on bg", "--color-text", [bg], 4.5],
    ["muted on bg", "--color-text-muted", [bg], 4.5],
    ["text on card", "--color-text", [surface], 4.5],
    ["muted on card", "--color-text-muted", [surface], 4.5],
    ["accent link on bg", "--color-accent", [bg], 4.5],
    ["sold-out text on card", "--color-sold-out", [surface], 4.5],
    ["text on glass (worst backdrop)", "--color-text", glassWorst, 4.5],
    ["muted on glass (worst backdrop)", "--color-text-muted", glassWorst, 4.5],
    ["focus ring vs bg (non-text, 1.4.11)", "--color-accent", [bg], 3],
  ];
  for (const [name, fgVar, bgs, min] of checks) {
    const worst = Math.min(...bgs.map((b) => ratio(parse(t[fgVar]), b)));
    rows.push({ mode, pair: name, ratio: +worst.toFixed(2), min, pass: worst >= min });
  }
}
// Over photos, assume the worst case: a pure-white region right behind the label.
const photo = (v) => over(parse(light[v]), WHITE);
const dimRatio = ratio(WHITE, photo("--glass-dim")), scrimRatio = ratio(WHITE, photo("--photo-scrim"));
// Finding: the HIG's 35% dimming layer alone gives white text only ~2.4:1 over a white photo,
// below even the 3:1 large-text minimum. So --glass-dim is for icon-only controls, and text gets --photo-scrim.
assert.ok(dimRatio < 3, "documents why 35% dimming is not used under text");
rows.push({ mode: "photo", pair: "white text on --photo-scrim over white photo", ratio: +scrimRatio.toFixed(2), min: 4.5, pass: scrimRatio >= 4.5 });

console.table(rows);
const failed = rows.filter((r) => !r.pass);
assert.deepEqual(failed, [], "all token pairs meet their minimum");
console.log("02-contrast-check: OK");
