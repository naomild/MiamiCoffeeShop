# Supabase JWTs, JWKS verification and getClaims

Sources (fetched 2026-12-09 via the Supabase docs search):
- https://supabase.com/docs/guides/auth/jwts
- https://supabase.com/docs/guides/auth/oauth-server/oauth-flows
- https://supabase.com/docs/reference/javascript/auth-getclaims

## The token
- Header `alg` is HS256, ES256 or RS256, with a `kid`.
- Payload includes `iss` = `https://<project_ref>.supabase.co/auth/v1`, `aud` = `authenticated`, `exp`, `sub` (user id), `role` = `authenticated`, `session_id`, `aal`, `amr`, `app_metadata`, `user_metadata`.

## Verify on the server (jose)
- JWKS endpoint: `https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json`.
- Recommended: `createRemoteJWKSet(new URL('.../auth/v1/.well-known/jwks.json'))`, then `jwtVerify(token, JWKS, { issuer: 'https://<project-ref>.supabase.co/auth/v1', audience: 'authenticated' })`.
- Always verify the signature, `iss`, `aud` = `authenticated` and `exp`.
- Asymmetric signing keys (RS256/ES256) are recommended so verifiers only need the public JWKS.

## getClaims (supabase-js)
- `getClaims()` verifies the JWT against `/.well-known/jwks.json` (cached, local WebCrypto) when the project uses asymmetric keys. With symmetric keys it calls the Auth server like `getUser`.
- Use `getClaims` to verify identity; `getUser` for a fresh server record (a network call). Never trust the user object from `getSession()` for authorization.

## OPEN FETCH ITEM
https://supabase.com/docs/guides/auth/signing-keys was NOT returned by the docs search. How to enable asymmetric signing keys on our project, and whether the current project still uses a symmetric (HS256) secret, is unverified. Until confirmed, the Function must fail closed if the JWKS has no matching key.

## For MiamiCoffeeShop
- A verified token only proves who the caller is. The `super_admin` check reads `public.profiles` (see `managing-user-data.md`), not `user_metadata`.
