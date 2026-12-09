// Checks 01-netlify.toml against our rules. Needs `smol-toml` (npm i -D smol-toml).
// Run: node knowledge/netlify-engineer/examples/01-check-netlify-toml.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "smol-toml";

const cfg = parse(readFileSync(new URL("./01-netlify.toml", import.meta.url), "utf8"));
const header = (path, name) =>
  cfg.headers.find((h) => h.for === path)?.values?.[name];

assert.match(cfg.build.command, /validate:menu/, "schema gate runs in every build");
assert.match(cfg.build.command, /npm test/, "tests gate runs in every build");
assert.equal(cfg.functions.directory, "netlify/functions");
assert.ok(cfg.functions.included_files.includes("schemas/menu.schema.json"));
assert.equal(cfg.context, undefined, "no per-context env values in the repo");
assert.equal(cfg.build.environment, undefined, "no env vars in netlify.toml (they would be in Git)");

const csp = header("/*", "Content-Security-Policy");
assert.match(csp, /connect-src 'self'/, "browser may only call our own /api/*");
assert.match(csp, /frame-ancestors 'none'/);
assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
assert.equal(header("/sw.js", "Cache-Control"), "no-cache");
assert.match(header("/assets/*", "Cache-Control"), /immutable/);
console.log("01-check-netlify-toml: OK");
