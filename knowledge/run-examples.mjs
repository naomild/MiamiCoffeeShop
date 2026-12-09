// Runs every runnable example in knowledge/*/examples and prints a pass/fail table.
// Usage: cd knowledge && npm install && npm run examples
// Needs Node 22.6+ (runs .ts files with built-in type stripping) and a Chromium for the two browser checks
// (in Claude Code cloud sessions Chromium is preinstalled; elsewhere run `npx playwright install chromium`).
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const runs = [
  ["agent-console-engineer", "node", ["agent-console-engineer/examples/01-sse-accumulator.ts"]],
  ["agent-console-engineer", "node", ["agent-console-engineer/examples/02-contents-api-commit.ts"]],
  ["agent-console-engineer", "node", ["agent-console-engineer/examples/03-git-data-atomic-commit.ts"]],
  ["netlify-engineer", "node", ["netlify-engineer/examples/01-check-netlify-toml.mjs"]],
  ["netlify-engineer", "node", ["netlify-engineer/examples/02-blobs-rate-counter.ts"]],
  ["netlify-engineer", "node", ["netlify-engineer/examples/03-background-job.ts"]],
  ["security-engineer", "node", ["security-engineer/examples/01-signed-session-cookie.ts"]],
  ["security-engineer", "node", ["security-engineer/examples/02-password-hash-scrypt.ts"]],
  ["security-engineer", "node", ["security-engineer/examples/03-path-allowlist.ts"]],
  ["mobile-pwa-engineer", "node", ["mobile-pwa-engineer/examples/01-check-manifest.mjs"]],
  ["mobile-pwa-engineer", "node", ["mobile-pwa-engineer/examples/02-sw-offline-test.cjs"]],
  ["mobile-pwa-engineer", "node", ["mobile-pwa-engineer/examples/03-install-entry.ts"]],
  ["qa-engineer", "npx", ["playwright", "test", "-c", "qa-engineer/examples", "--project=mobile-chromium", "--project=desktop-chromium", "--trace", "off", "--reporter=line"]],
  ["ui-designer-apple-liquid-glass", "node", ["ui-designer-apple-liquid-glass/examples/02-contrast-check.mjs"]],
  ["menu-data-nutrition-steward", "node", ["menu-data-nutrition-steward/examples/01-validate-item.mjs"]],
  ["menu-data-nutrition-steward", "node", ["menu-data-nutrition-steward/examples/02-fdc-estimate.ts"]],
  ["bilingual-content-editor", "node", ["bilingual-content-editor/examples/02-format.ts"]],
  ["software-architect", "node", ["software-architect/examples/01-validate-menu.mjs"]],
  ["software-architect", "node", ["software-architect/examples/03-api-boundaries.ts"]],
  ["meta-agent-builder", "node", ["meta-agent-builder/examples/03-check-team.mjs"]],
];

let failed = 0;
for (const [agent, cmd, args] of runs) {
  const r = spawnSync(cmd, args, { cwd: here, encoding: "utf8", timeout: 300_000 });
  const ok = r.status === 0;
  if (!ok) failed++;
  const last = (r.stdout + r.stderr).trim().split("\n").filter(Boolean).pop() ?? "";
  console.log(`${ok ? "PASS" : "FAIL"}  ${agent.padEnd(32)} ${args.at(-1) === "--reporter=line" ? "qa-engineer/examples/01-menu-a11y.spec.ts" : args[0]}  ${ok ? "" : "\n      " + last}`);
}
console.log(`\n${runs.length - failed}/${runs.length} examples passed`);
process.exit(failed ? 1 : 0);
