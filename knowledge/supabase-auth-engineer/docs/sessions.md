# Supabase Auth: sessions

Source (fetched 2026-12-09 via the Supabase docs search): https://supabase.com/docs/guides/auth/sessions

## Key facts
- Access tokens are short-lived (5 minutes to 1 hour). Refresh tokens never expire but are single-use.
- A session ends on sign-out, password change, inactivity timeout, maximum lifetime, or sign-in elsewhere (depending on configuration).
- Every access token has a `session_id` claim.

## For MiamiCoffeeShop
- The browser client refreshes tokens itself; Functions only ever see the access token. Short expiry limits the window after sign-out (see `sign-up-sign-in-sign-out.md`). Which timeouts our project has set is unverified.
