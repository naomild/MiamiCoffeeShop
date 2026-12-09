/**
 * Staff password gate for the Agent Console (docs/04 §4.3, knowledge/security-engineer/examples).
 *
 * v1 is stateless: the cookie holds `issuedAt.signature` (HMAC-SHA256 with SESSION_SECRET),
 * so no Blobs store is needed yet. It is __Host-, Secure, HttpOnly, SameSite=Strict and expires
 * after 8 hours (absolute timeout). Logout clears the cookie; server-side revocation and the
 * 30-minute idle timeout arrive with the Blobs-backed sessions (open question in docs/decisions.md).
 *
 * The gate is ON when STAFF_PASSWORD_HASH is set. Without it the Console runs in open demo mode,
 * protected only by the per-IP rate limit and the per-request token caps.
 */
import { createHmac, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;

export const COOKIE = "__Host-mcs_session";
export const ABSOLUTE_MS = 8 * 3_600_000;

const sign = (payload: string, secret: string) => createHmac("sha256", secret).update(payload).digest("base64url");

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function gateEnabled(env: { STAFF_PASSWORD_HASH?: string }): boolean {
  return Boolean(env.STAFF_PASSWORD_HASH?.trim());
}

export function sessionCookie(secret: string, now = Date.now()): string {
  const payload = String(now);
  return `${COOKIE}=${payload}.${sign(payload, secret)}; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=${ABSOLUTE_MS / 1000}`;
}

export const clearedCookie = `${COOKIE}=; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`;

export function hasValidSession(cookieHeader: string | null, secret: string | undefined, now = Date.now()): boolean {
  if (!secret) return false;
  const raw = cookieHeader?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (!raw) return false;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig || !safeEqual(sig, sign(payload, secret))) return false;
  const issuedAt = Number(payload);
  return Number.isFinite(issuedAt) && issuedAt <= now + 60_000 && now - issuedAt <= ABSOLUTE_MS;
}

/** Stored format: scrypt$N$r$p$saltB64$hashB64 (made by `npm run hash-password`). */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.trim().split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [N, r, p] = parts.slice(1, 4).map(Number);
  const salt = Buffer.from(parts[4], "base64");
  const expected = Buffer.from(parts[5], "base64");
  if (!N || !r || !p || !salt.length || !expected.length) return false;
  const got = await scrypt(password, salt, expected.length, { N, r, p, maxmem: 256 * N * r + 1024 * 1024 });
  return got.length === expected.length && timingSafeEqual(got, expected);
}

/** Same-origin check for state-changing requests (OWASP CSRF: Fetch Metadata, Origin fallback). */
export function isSameOrigin(req: Request): boolean {
  const site = req.headers.get("sec-fetch-site");
  if (site) return site === "same-origin" || site === "none";
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser client (curl): no ambient cookies to abuse
  try {
    return new URL(origin).host === new URL(req.url).host;
  } catch {
    return false;
  }
}
