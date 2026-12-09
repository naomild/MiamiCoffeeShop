/**
 * Example 3: the Function routes as one typed table, with the architecture rules checked in code
 * (docs/03 §3.1 diagram, docs/04 §4.5 rate limits, decisions D2–D4).
 * Run: node knowledge/software-architect/examples/03-api-boundaries.ts
 */
import assert from "node:assert/strict";

type Auth = "public" | "staff-session" | "internal-hmac";
type Limit = { kind: "netlify-rule"; perMin: number } | { kind: "blobs-counter"; per: string } | { kind: "cdn-cache"; maxAgeS: number };
interface Route {
  method: "GET" | "POST"; path: string; auth: Auth; limit: Limit;
  calls: ("blobs" | "claude" | "github" | "usda")[]; background?: boolean; owner: string;
}

export const ROUTES: Route[] = [
  { method: "GET",  path: "/api/availability",            auth: "public",        limit: { kind: "cdn-cache", maxAgeS: 30 },             calls: ["blobs"],  owner: "netlify-engineer" },
  { method: "POST", path: "/api/staff/availability",      auth: "staff-session", limit: { kind: "blobs-counter", per: "60/h/session" }, calls: ["blobs"],  owner: "netlify-engineer" },
  { method: "POST", path: "/api/auth/login",              auth: "public",        limit: { kind: "netlify-rule", perMin: 5 },            calls: ["blobs"],  owner: "security-engineer" },
  { method: "POST", path: "/api/auth/logout",             auth: "staff-session", limit: { kind: "blobs-counter", per: "not in docs/04; proposed 60/h/session" }, calls: ["blobs"],  owner: "security-engineer" },
  { method: "POST", path: "/api/nutrition-estimate",      auth: "staff-session", limit: { kind: "blobs-counter", per: "30/h" },         calls: ["usda", "blobs"], owner: "menu-data-nutrition-steward" },
  { method: "POST", path: "/api/agents/chat",             auth: "staff-session", limit: { kind: "netlify-rule", perMin: 20 },           calls: ["claude", "blobs"], owner: "agent-console-engineer" },
  { method: "POST", path: "/api/agents/jobs",             auth: "staff-session", limit: { kind: "blobs-counter", per: "5/h/session" },  calls: ["blobs"],  owner: "agent-console-engineer" },
  { method: "POST", path: "/.netlify/functions/agent-job-background", auth: "internal-hmac", limit: { kind: "blobs-counter", per: "2 running" }, calls: ["claude", "blobs"], background: true, owner: "agent-console-engineer" },
  { method: "GET",  path: "/api/agents/jobs/:id",         auth: "staff-session", limit: { kind: "blobs-counter", per: "polling" },      calls: ["blobs"],  owner: "agent-console-engineer" },
  { method: "POST", path: "/api/proposals/:id/approve",   auth: "staff-session", limit: { kind: "blobs-counter", per: "10/h" },         calls: ["github", "blobs"], owner: "agent-console-engineer" },
];

export function architectureViolations(routes: Route[]): string[] {
  const v: string[] = [];
  const rules = routes.filter((r) => r.limit.kind === "netlify-rule");
  if (rules.length > 2) v.push(`D4: ${rules.length} Netlify rateLimit rules; the Free plan allows 2`);
  for (const r of routes) {
    const id = `${r.method} ${r.path}`;
    if (r.auth === "public" && r.calls.some((c) => c === "claude" || c === "github" || c === "usda")) v.push(`${id}: public route calls a paid or privileged API`);
    if (r.calls.includes("usda") && r.auth !== "staff-session") v.push(`D2: ${id}: USDA is staff-only`);
    if (r.calls.includes("github") && !/\/approve$/.test(r.path)) v.push(`D3: ${id}: only Approve may commit to GitHub`);
    if (r.method === "POST" && r.auth === "public" && r.path !== "/api/auth/login") v.push(`${id}: unauthenticated write`);
    if (r.background && r.auth !== "internal-hmac") v.push(`${id}: background functions must only be callable internally`);
  }
  return v;
}

// ---- self-check ----
assert.deepEqual(architectureViolations(ROUTES), []);
assert.deepEqual(
  architectureViolations([...ROUTES, { method: "POST", path: "/api/menu-search-ai", auth: "public", limit: { kind: "netlify-rule", perMin: 10 }, calls: ["claude"], owner: "?" }]),
  ["D4: 3 Netlify rateLimit rules; the Free plan allows 2", "POST /api/menu-search-ai: public route calls a paid or privileged API", "POST /api/menu-search-ai: unauthenticated write"],
);
assert.ok(architectureViolations([{ ...ROUTES[4], auth: "public" }]).some((m) => m.startsWith("D2:")));
console.log("03-api-boundaries: OK");
