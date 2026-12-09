// Checks a manifest against the Chromium installability rules in docs/mdn-installability-and-manifest.md.
// Run: node knowledge/mobile-pwa-engineer/examples/01-check-manifest.mjs [path/to/manifest]
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export function installProblems(m) {
  const p = [];
  if (!m.name && !m.short_name) p.push("needs name or short_name");
  const sizes = (m.icons ?? []).flatMap((i) => (i.sizes ?? "").split(/\s+/));
  for (const s of ["192x192", "512x512"]) if (!sizes.includes(s)) p.push(`needs a ${s} icon`);
  if (!m.start_url) p.push("needs start_url");
  const modes = [...(m.display_override ?? []), m.display].filter(Boolean);
  if (!modes.some((d) => ["standalone", "fullscreen", "minimal-ui"].includes(d))) p.push("display must be standalone, fullscreen or minimal-ui");
  if (m.prefer_related_applications === true) p.push("prefer_related_applications must not be true");
  if (m.start_url && m.scope && !new URL(m.start_url, "https://x").pathname.startsWith(new URL(m.scope, "https://x").pathname)) p.push("start_url must be inside scope");
  if (!(m.icons ?? []).some((i) => (i.purpose ?? "").includes("maskable"))) p.push("add a maskable icon for Android");
  return p;
}

const file = process.argv[2] ?? fileURLToPath(new URL("./01-manifest.webmanifest", import.meta.url));
const manifest = JSON.parse(readFileSync(file, "utf8"));
assert.deepEqual(installProblems(manifest), [], "our manifest is installable");
assert.deepEqual(installProblems({ ...manifest, icons: manifest.icons.slice(1) }), ["needs a 192x192 icon"]);
assert.ok(installProblems({ ...manifest, prefer_related_applications: true }).length === 1);
assert.ok(installProblems({ ...manifest, display: "browser" }).includes("display must be standalone, fullscreen or minimal-ui"));
console.log("01-check-manifest: OK");
