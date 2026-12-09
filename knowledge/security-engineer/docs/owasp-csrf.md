# OWASP: CSRF prevention

**Source** (fetched 2026-12-09): https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html

## Key facts (the cheat sheet's summary list)
- Use **Fetch Metadata headers** (`Sec-Fetch-Site` and related) with fallbacks to block cross-site state-changing requests.
- Stateful software: the **synchronizer token pattern**. Stateless software: **double-submit cookies**.
- APIs that can't use `<form>`: consider **custom request headers**.
- Add at least one defense-in-depth mitigation (for example SameSite cookies).
- Synchronizer tokens are generated **server-side**, once per session or per request. Per-request tokens are stronger, but they can break the Back button.

## What this means for MiamiCoffeeShop
Every state-changing staff endpoint (POST/PUT/DELETE under `/api/`) must pass all of these checks:
1. **`Sec-Fetch-Site`** is `same-origin` (reject `cross-site` and `same-site`). If the header is missing (older browsers), fall back to the **`Origin`** check.
2. **`Origin`** equals our site origin exactly.
3. A **custom header** `X-MCS-CSRF: <token>` matches the token stored in the session record. The page reads the token from `/api/auth/session`. A cross-site form can't set custom headers.
4. The `SameSite=Strict` session cookie adds defense in depth.
- Example: `examples/01-signed-session-cookie.ts` includes the `isSameOriginRequest()` check.
