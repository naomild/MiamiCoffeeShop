/**
 * Example 3: the server-side path allow-list for Approve -> commit.
 *
 * What good looks like (OWASP LLM: enforce permissions at the tool boundary):
 *  - normalize first, then match; reject "..", absolute paths, backslashes, NUL, encoded tricks
 *  - deny-list wins over allow-list
 *  - per-agent narrowing on top of the global allow-list (roster §4)
 *  - pure function, no I/O, so it is easy to test exhaustively
 *
 * Run: node knowledge/security-engineer/examples/03-path-allowlist.ts
 */
import assert from "node:assert/strict";
import { posix } from "node:path";

const GLOBAL_ALLOW = [/^data\/menu\.json$/, /^public\/images\/menu\/[a-z0-9-]+\.(webp|jpg|jpeg|png|avif)$/, /^src\/(components|styles|i18n)\/[A-Za-z0-9_\-/]+\.(ts|css|json)$/];
const DENY = [/^netlify\//, /^netlify\.toml$/, /^\.github\//, /^\.claude\//, /^scripts\//, /^schemas\//, /^package(-lock)?\.json$/, /^\.env/, /^src\/sw\.ts$/];
const PER_AGENT: Record<string, RegExp[]> = {
  "menu-data-nutrition-steward": [/^data\/menu\.json$/],
  "bilingual-content-editor": [/^data\/menu\.json$/, /^src\/i18n\//],
  "ui-designer-apple-liquid-glass": [/^src\/styles\//],
  "mobile-pwa-engineer": [/^src\/(components|styles|i18n)\//, /^public\/images\/menu\//],
};

export function checkPath(agent: string, input: string): { ok: true; path: string } | { ok: false; reason: string } {
  if (typeof input !== "string" || input.length === 0 || input.length > 200) return { ok: false, reason: "bad length" };
  if (/[\\\0%]/.test(input) || input.startsWith("/")) return { ok: false, reason: "forbidden characters or absolute path" };
  const path = posix.normalize(input);
  if (path !== input || path.split("/").includes("..")) return { ok: false, reason: "path is not normalized" };
  if (DENY.some((re) => re.test(path))) return { ok: false, reason: "deny-listed" };
  if (!GLOBAL_ALLOW.some((re) => re.test(path))) return { ok: false, reason: "not on the allow-list" };
  if (!(PER_AGENT[agent] ?? []).some((re) => re.test(path))) return { ok: false, reason: `not allowed for ${agent}` };
  return { ok: true, path };
}

// ---- self-check ----
const ok = (a: string, p: string) => assert.equal(checkPath(a, p).ok, true, `${a} ${p}`);
const no = (a: string, p: string) => assert.equal(checkPath(a, p).ok, false, `${a} ${p}`);
ok("menu-data-nutrition-steward", "data/menu.json");
ok("bilingual-content-editor", "src/i18n/es.json");
ok("mobile-pwa-engineer", "public/images/menu/cafecito.webp");
no("menu-data-nutrition-steward", "src/i18n/es.json");             // per-agent narrowing
no("ui-designer-apple-liquid-glass", "data/menu.json");
no("mobile-pwa-engineer", "src/sw.ts");                            // deny-listed
no("mobile-pwa-engineer", "src/components/../../netlify.toml");    // traversal
no("mobile-pwa-engineer", "src/components/./Card.ts");             // not normalized
no("mobile-pwa-engineer", "/data/menu.json");                      // absolute
no("mobile-pwa-engineer", "src\\components\\Card.ts");             // backslashes
no("mobile-pwa-engineer", "src/components/%2e%2e/x.ts");           // encoded
no("menu-data-nutrition-steward", ".github/workflows/deploy.yml");
no("menu-data-nutrition-steward", ".env");
no("unknown-agent", "data/menu.json");
console.log("03-path-allowlist: OK");
