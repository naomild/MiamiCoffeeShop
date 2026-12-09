# Supabase custom claims and role-based access control (optional)

Source (fetched 2026-12-09 via the Supabase docs search): https://supabase.com/docs/guides/api/custom-claims-and-role-based-access-control-rbac

## Key facts
- RBAC uses a Custom Access Token Auth Hook, `public.custom_access_token_hook(event jsonb)`, that adds a `user_role` claim from a `user_roles` table.
- Enable it under Authentication > Hooks. Grant execute on the function to `supabase_auth_admin` and revoke it from `authenticated`, `anon` and `public`.
- Claims only change when the token refreshes.

## For MiamiCoffeeShop
- Optional. We read `role` from `public.profiles` on every request instead, so a role change applies immediately. Revisit only if per-request lookups become a problem.
