# Supabase API keys: publishable vs secret

Source (fetched 2026-12-09 via the Supabase docs search): https://supabase.com/docs/guides/getting-started/api-keys
Related: https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys

## Key facts
- **Publishable key** `sb_publishable_...`: low privilege, "Safe to expose online: web page, mobile or desktop app, ... source code". With a logged-in user the Postgres role is `authenticated`, otherwise `anon`.
- **Secret key** `sb_secret_...`: elevated, bypasses RLS (`service_role`, BYPASSRLS). Backend only, never in a browser; it returns 401 when used from a browser (User-Agent). "You don't need to have any secret keys if you are not using them."
- Legacy `anon` (= publishable) and `service_role` (= secret) are JWTs. The migration page says they keep working until the end of 2026.
- Publishable and secret keys cannot be sent as `Authorization: Bearer`; send them in the `apikey` header. supabase-js sends `apikey` plus `Authorization` = the user's session JWT when logged in.

## For MiamiCoffeeShop
- Public config: `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (browser: `VITE_` copies). We use no secret key. The legacy-key end date (end of 2026) is close: use only the new keys.
