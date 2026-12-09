---
name: supabase-auth
description: "Staff sign-in with Supabase Auth: browser client with the publishable key, email and password sign-up, log-in, log-out, forgot password, Continue with Google, redirect URLs, and server-side verification of the access token (JWKS, issuer, audience, expiry) in every staff Function."
user-invocable: false
---

# Supabase Auth (MiamiCoffeeShop)

Source notes with official links: `knowledge/supabase-auth-engineer/docs/`. Decisions: `docs/decisions.md` (Supabase replaces the old staff password gate).

## Client (browser)
- `createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)`. The publishable key (`sb_publishable_...`) is low privilege and documented as safe to expose. The browser build reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- **Never the secret key** (`sb_secret_...`, bypasses RLS). Not in the repo, client code, logs, chat or the Console. Don't add it to Netlify unless a decision says so.
- Flows: `signUp`, `signInWithPassword`, `signOut({ scope: 'local' })`, `resetPasswordForEmail(email, { redirectTo })` then `updateUser({ password })` on the `PASSWORD_RECOVERY` event, and `signInWithOAuth({ provider: 'google', options: { redirectTo } })`.
- Show generic errors: Supabase may not say whether an account exists. Don't build a user-lookup oracle.

## Redirect URLs
- Every `redirectTo` must be on the Redirect URLs allow list; set the Site URL to the production URL. Exact paths in production; `**` only for local dev and Netlify deploy previews.
- The Google client secret lives only in the Supabase dashboard.

## Server (every staff, agent and proposal Function)
1. Read `Authorization: Bearer <access token>`. No token: 401.
2. Verify with `jose`: `jwtVerify(token, createRemoteJWKSet(<project>/auth/v1/.well-known/jwks.json), { issuer: <project>/auth/v1, audience: 'authenticated' })`. `exp` is checked by default. Any failure: 401.
3. Look up the caller's `role` in `public.profiles` for `sub` (server-side, never trust a role sent by the browser or `user_metadata`). Not `super_admin`: 403.
4. Fail closed on any error, and keep the Origin check on non-GET requests.
- A sign-out can't revoke an access token before it expires, so keep roles checked on every request.

## Review checklist
Publishable key only? Redirect URL on the allow list? Token verified (signature, iss, aud, exp)? Role read from the database? 401 vs 403 correct? No secret in logs?

---
_Roster skill S33. Owner: `supabase-auth-engineer`. Shared by: `security-engineer`, `agent-console-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
