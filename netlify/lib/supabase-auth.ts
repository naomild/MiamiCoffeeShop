/**
 * Supabase Auth guard for every staff / agent / proposal Function (decision D11, docs/04 §4.5.1).
 *
 *   const auth = await requireSuperAdmin(req);
 *   if (!auth.ok) return auth.response;          // 401 / 403 / 503, JSON {error}
 *   auth.user                                    // { id, email, role: "super_admin" }
 *
 * Verification order (fail closed at every step, generic messages, tokens never echoed):
 *   1. config: SUPABASE_URL + SUPABASE_PUBLISHABLE_KEY set and sane          → else 503
 *   2. same-origin for state-changing methods (Sec-Fetch-Site, else Origin)  → else 403
 *   3. `Authorization: Bearer <jwt>` present and well formed                 → else 401
 *   4. jose jwtVerify against the project JWKS: signature, alg ES256/RS256 only,
 *      iss = `${SUPABASE_URL}/auth/v1`, aud = "authenticated", exp/sub present → else 401
 *   5. role from public.profiles (RLS: a user reads only their own row), queried with the
 *      publishable key + the user's own JWT; must be exactly "super_admin"  → else 403
 *
 * The role is NEVER read from the request body, the query string or JWT user_metadata
 * (user-editable: https://supabase.com/docs/guides/database/postgres/row-level-security).
 * Only the publishable key is used; a secret / service_role key here is refused (503).
 *
 * Sources (fetched 2026-12-09 via Supabase docs search):
 *   https://supabase.com/docs/guides/auth/jwts (JWKS URL, iss/aud, jose recipe)
 *   https://supabase.com/docs/guides/getting-started/api-keys (publishable vs secret keys)
 *   https://supabase.com/docs/guides/auth/managing-user-data (profiles table)
 */
import { createRemoteJWKSet, decodeJwt, jwtVerify, type JWTPayload, type JWTVerifyGetKey } from "jose";
import { json } from "./http.ts";

export type AuthEnv = { SUPABASE_URL?: string; SUPABASE_PUBLISHABLE_KEY?: string };
export type SuperAdmin = { id: string; email: string; role: "super_admin" };
export type AuthResult = { ok: true; user: SuperAdmin } | { ok: false; response: Response };
/** Test seams. Production uses the remote JWKS (cached per URL) and global fetch. */
export type AuthDeps = { jwks?: JWTVerifyGetKey; fetch?: typeof fetch };

export const ALGORITHMS = ["ES256", "RS256"] as const;
export const AUDIENCE = "authenticated";
export const SUPER_ADMIN = "super_admin";
const MAX_TOKEN_LENGTH = 8_192;
const PROFILE_TIMEOUT_MS = 5_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JWT_SHAPE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const deny = (status: 401 | 403 | 503, error: string): AuthResult => ({
  ok: false,
  response: json({ error }, status, status === 401 ? { "www-authenticate": 'Bearer realm="staff"' } : {}),
});

/** `https://<ref>.supabase.co` without a trailing slash, or null if unusable (http only for localhost). */
export function supabaseBaseUrl(raw: string | undefined): string | null {
  if (!raw?.trim()) return null;
  try {
    const u = new URL(raw.trim());
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
    if (u.protocol !== "https:" && !(local && u.protocol === "http:")) return null;
    if (u.username || u.password || u.search || u.hash || (u.pathname !== "/" && u.pathname !== "")) return null;
    return u.origin;
  } catch {
    return null;
  }
}

/** True only for a key that is safe in this role: never a secret key or a legacy service_role JWT. */
export function isPublishableKey(key: string | undefined): boolean {
  const k = key?.trim();
  if (!k) return false;
  if (k.startsWith("sb_secret_")) return false;
  if (k.startsWith("sb_publishable_")) return true;
  if (JWT_SHAPE.test(k)) {
    try {
      return decodeJwt(k).role === "anon"; // legacy anon key (works until end of 2026 per Supabase)
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * CSRF guard (OWASP CSRF cheat sheet: Fetch Metadata with an Origin fallback).
 * Safe methods pass. For anything else: Sec-Fetch-Site must be "same-origin"; if the browser did
 * not send it, Origin must equal the request origin. Missing both is REJECTED (fixes the v1
 * session.ts behavior that let header-less POSTs through).
 */
export function isSameOriginRequest(req: Request): boolean {
  if (SAFE_METHODS.has(req.method.toUpperCase())) return true;
  const site = req.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(req.url).origin;
  } catch {
    return false;
  }
}

/** The raw JWT from `Authorization: Bearer <jwt>`, or null. Never log the return value. */
export function bearerToken(req: Request): string | null {
  const h = req.headers.get("authorization");
  if (!h || h.length > MAX_TOKEN_LENGTH + 7) return null;
  const m = /^Bearer ([^\s]+)$/.exec(h.trim());
  return m && JWT_SHAPE.test(m[1]) ? m[1] : null;
}

/** Pure role guard over the PostgREST response body: exactly one row whose role is super_admin. */
export function isSuperAdminRows(rows: unknown): boolean {
  return Array.isArray(rows) && rows.length === 1 && (rows[0] as { role?: unknown } | null)?.role === SUPER_ADMIN;
}

const jwksCache = new Map<string, JWTVerifyGetKey>();
function remoteJwks(base: string): JWTVerifyGetKey {
  const url = `${base}/auth/v1/.well-known/jwks.json`;
  let getKey = jwksCache.get(url);
  if (!getKey) {
    getKey = createRemoteJWKSet(new URL(url));
    jwksCache.set(url, getKey);
  }
  return getKey;
}
/** For tests only. */
export function clearJwksCache(): void {
  jwksCache.clear();
}

/** Step 4 alone: verify a Supabase access token. Throws on any failure. */
export async function verifySupabaseJwt(token: string, base: string, jwks: JWTVerifyGetKey): Promise<JWTPayload & { sub: string }> {
  const { payload } = await jwtVerify(token, jwks, {
    issuer: `${base}/auth/v1`,
    audience: AUDIENCE,
    algorithms: [...ALGORITHMS],
    requiredClaims: ["exp", "sub"],
  });
  if (typeof payload.sub !== "string" || !UUID.test(payload.sub)) throw new Error("bad sub");
  if (payload.role !== "authenticated") throw new Error("not an authenticated-role token");
  return payload as JWTPayload & { sub: string };
}

export async function requireSuperAdmin(
  req: Request,
  env: AuthEnv = { SUPABASE_URL: process.env.SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY },
  deps: AuthDeps = {},
): Promise<AuthResult> {
  // 1. Fail closed when not configured. There is no open mode.
  const base = supabaseBaseUrl(env.SUPABASE_URL);
  const apikey = env.SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!base || !isPublishableKey(apikey)) return deny(503, "Staff sign-in is not configured.");

  // 2. CSRF (defense in depth: a bearer token is not an ambient credential, but keep the check).
  if (!isSameOriginRequest(req)) return deny(403, "Cross-site request refused.");

  // 3. Token present and well formed.
  const token = bearerToken(req);
  if (!token) return deny(401, "Sign in required.");

  // 4. Signature, algorithm, issuer, audience, expiry.
  let payload: JWTPayload & { sub: string };
  try {
    payload = await verifySupabaseJwt(token, base, deps.jwks ?? remoteJwks(base));
  } catch {
    return deny(401, "Your session is invalid or has expired. Sign in again.");
  }

  // 5. Role from public.profiles, read under RLS with the user's own JWT.
  const doFetch = deps.fetch ?? fetch;
  try {
    const url = `${base}/rest/v1/profiles?select=role&id=eq.${encodeURIComponent(payload.sub)}`;
    const res = await doFetch(url, {
      method: "GET",
      headers: { apikey: apikey!, authorization: `Bearer ${token}`, accept: "application/json" },
      signal: AbortSignal.timeout(PROFILE_TIMEOUT_MS),
    });
    if (!res.ok) return deny(403, "Not allowed.");
    if (!isSuperAdminRows(await res.json())) return deny(403, "Not allowed.");
  } catch {
    return deny(403, "Not allowed.");
  }

  const email = typeof payload.email === "string" ? payload.email : "";
  return { ok: true, user: { id: payload.sub, email, role: SUPER_ADMIN } };
}
