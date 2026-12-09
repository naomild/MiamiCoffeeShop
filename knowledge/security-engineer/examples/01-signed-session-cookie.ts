/**
 * Example 1: the staff session cookie and the same-origin check.
 *
 * What good looks like (OWASP Session Management + CSRF cheat sheets):
 *  - random 256-bit session id, HMAC-signed with SESSION_SECRET (server env only)
 *  - __Host- prefix, Secure, HttpOnly, SameSite=Strict, Path=/, no Domain
 *  - constant-time signature comparison
 *  - server-side idle (30 min) and absolute (8 h) timeouts
 *  - state-changing requests must be same-origin (Sec-Fetch-Site, falling back to Origin)
 *    and carry the per-session CSRF token in a custom header
 *
 * Run: node knowledge/security-engineer/examples/01-signed-session-cookie.ts
 */
import assert from "node:assert/strict";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const COOKIE = "__Host-mcs_session";
const IDLE_MS = 30 * 60_000, ABSOLUTE_MS = 8 * 3_600_000;

const sign = (id: string, secret: string) => createHmac("sha256", secret).update(id).digest("base64url");

export function newSession(secret: string, now = Date.now()) {
  const id = randomBytes(32).toString("base64url");
  const csrf = randomBytes(32).toString("base64url");
  const cookie = `${COOKIE}=${id}.${sign(id, secret)}; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=${ABSOLUTE_MS / 1000}`;
  return { id, cookie, record: { createdAt: now, lastSeenAt: now, csrf } };
}

export function readSessionId(cookieHeader: string | null, secret: string): string | null {
  const raw = cookieHeader?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (!raw) return null;
  const [id, sig] = raw.split(".");
  if (!id || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(id, secret));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}

export function isActive(rec: { createdAt: number; lastSeenAt: number }, now = Date.now()) {
  return now - rec.lastSeenAt <= IDLE_MS && now - rec.createdAt <= ABSOLUTE_MS;
}

export function isSameOriginRequest(req: Request, siteOrigin: string, sessionCsrf: string): boolean {
  const sfs = req.headers.get("sec-fetch-site");
  if (sfs && sfs !== "same-origin") return false;
  if (!sfs && req.headers.get("origin") !== siteOrigin) return false;
  const token = req.headers.get("x-mcs-csrf") ?? "";
  const a = Buffer.from(token), b = Buffer.from(sessionCsrf);
  return a.length === b.length && timingSafeEqual(a, b);
}

// ---- self-check ----
const SECRET = randomBytes(32).toString("hex"); // in production: Netlify.env.get("SESSION_SECRET")
const s = newSession(SECRET, 1_000);
assert.match(s.cookie, /^__Host-mcs_session=/);
for (const attr of ["Secure", "HttpOnly", "SameSite=Strict", "Path=/"]) assert.ok(s.cookie.includes(attr), attr);
assert.ok(!/Domain=/i.test(s.cookie), "__Host- cookies must not set Domain");

const header = `theme=dark; ${s.cookie.split(";")[0]}`;
assert.equal(readSessionId(header, SECRET), s.id);
assert.equal(readSessionId(header.replace(/.$/, "x"), SECRET), null, "tampered signature is rejected");
assert.equal(readSessionId(header, "other-secret"), null);
assert.equal(readSessionId(null, SECRET), null);

assert.ok(isActive(s.record, 1_000 + 29 * 60_000));
assert.ok(!isActive(s.record, 1_000 + 31 * 60_000), "idle timeout");
assert.ok(!isActive({ createdAt: 0, lastSeenAt: 9 * 3_600_000 }, 9 * 3_600_000), "absolute timeout");

const site = "https://menu.example.com";
const req = (h: Record<string, string>) => new Request(`${site}/api/proposals/approve`, { method: "POST", headers: h });
assert.ok(isSameOriginRequest(req({ "sec-fetch-site": "same-origin", "x-mcs-csrf": s.record.csrf }), site, s.record.csrf));
assert.ok(!isSameOriginRequest(req({ "sec-fetch-site": "cross-site", "x-mcs-csrf": s.record.csrf }), site, s.record.csrf));
assert.ok(!isSameOriginRequest(req({ origin: "https://evil.example", "x-mcs-csrf": s.record.csrf }), site, s.record.csrf));
assert.ok(isSameOriginRequest(req({ origin: site, "x-mcs-csrf": s.record.csrf }), site, s.record.csrf), "Origin fallback");
assert.ok(!isSameOriginRequest(req({ "sec-fetch-site": "same-origin" }), site, s.record.csrf), "missing CSRF header");
console.log("01-signed-session-cookie: OK");
