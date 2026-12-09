# Postgres row level security and column-level security (Supabase)

Sources (fetched 2026-12-09 via the Supabase docs search):
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/database/postgres/column-level-security

## Row level security
- RLS must be enabled on every table in an exposed schema (default `public`). Tables created in raw SQL need `alter table ... enable row level security;` and only the grants each role needs.
- With RLS on and no policies, nothing is accessible through the API with a publishable key.
- Roles: `anon` (not logged in) and `authenticated` (logged in). Use `to authenticated` in policies.
- `auth.uid()` returns null when unauthenticated. Recommended: `auth.uid() IS NOT NULL AND auth.uid() = user_id`.
- Performance: wrap as `(select auth.uid())`, add indexes, specify roles with `TO`.
- UPDATE needs a matching SELECT policy. `using` checks the existing row, `with check` the new row.
- `auth.jwt()`: never authorize on `user_metadata` / `raw_user_meta_data` (users can edit it). `raw_app_meta_data` cannot be changed by the user. JWT claims are not fresh until the token refreshes.
- Security-definer functions must never live in an exposed schema. Service keys bypass RLS and must never be used in the browser.

## Column-level security
- Privileges per column: `revoke update on table public.posts from authenticated; grant update (title, content) on table public.posts to authenticated;`
- Caution (advanced): Supabase recommends "RLS policies in combination with a dedicated table for handling user roles" for most cases. A role restricted this way cannot `select *`.

## For MiamiCoffeeShop
- A dedicated `profiles` table with RLS fits the recommendation. Making `role` unwritable from the browser is a column privilege or "no UPDATE policy" decision; the exact SQL is ours to write and test, it is not in these pages.
