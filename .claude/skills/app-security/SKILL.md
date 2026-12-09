---
name: app-security
description: "Secure the MiamiCoffeeShop web app and Functions: staff password gate, hashed password, HMAC-signed HttpOnly session cookie, CSRF/Origin checks, CSP and headers, rate limiting and lockout, secrets handling."
user-invocable: false
---

# Application security

Source: `docs/04-agent-console-and-security.md` §4.5, decision D4.

## Staff authentication (our own gate: no paid Netlify password protection on Free)
- `STAFF_PASSWORD_HASH` (scrypt or argon2), compared in constant time.
- Session cookie `mcs_staff=<payload>.<HMAC-SHA256(SESSION_SECRET)>; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`. The session ID is stored in Blobs `sessions`, so logout and "log out everyone" work.
- **Every** staff, agent and proposal Function calls `requireStaff()`. Hiding the page isn't protection.
- Brute force: the Netlify `rateLimit` rule on login (5/min/IP) plus a Blobs lockout (15 min after 10 failures).

## Request hygiene
- CSRF: `SameSite=Strict` plus an `Origin` equality check on every non-GET request.
- Validate all JSON bodies (Ajv or zod). Cap body sizes.
- CSP `default-src 'self'; connect-src 'self'; script-src 'self'; frame-ancestors 'none'`, plus `nosniff`, `Referrer-Policy` and `Permissions-Policy`.

## Secrets
- Only in Netlify env vars, read only by Functions (the Free plan can't scope them, so the build must never read them). Grep `dist/` in CI for `sk-ant-`, `github_pat_` and the FDC key, and fail if found.
- Sanitize errors from upstream APIs. Don't log request bodies that contain passwords.

## Review checklist for any new endpoint
Auth? Origin check? Input validation? Rate limit (a Blobs counter, since the 2 Netlify rules are used)? Output sanitized? Audit-logged?

---
_Roster skill S25. Owner: `security-engineer`. Shared by: `agent-console-engineer`, `netlify-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
