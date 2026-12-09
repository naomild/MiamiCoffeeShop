---
name: row-level-security
description: "Design Postgres row level security for Supabase: the public.profiles table linked to auth.users, owner-only reads, a role nobody can change from the browser, the new-user trigger, column-level privileges, and owner-only super_admin assignment."
user-invocable: false
---

# Row level security (MiamiCoffeeShop)

Source notes with official links: `knowledge/supabase-auth-engineer/docs/`.

## Rules
1. Enable RLS on every table in an exposed schema (`public`). With RLS on and no policy, the publishable key sees nothing.
2. `public.profiles`: `id uuid primary key references auth.users on delete cascade`, plus `role` (default `user`). People read only their own row: `using ((select auth.uid()) = id)`, `to authenticated`.
3. **Nobody changes their own role from the browser.** Prefer no UPDATE policy on `role`. If users may edit other columns, grant column privileges only (`revoke update ... ; grant update (display_name) ...`) so `role` is never writable. UPDATE needs a matching SELECT policy; `using` checks the old row, `with check` the new one.
4. Never authorize on `user_metadata` (users can edit it). `raw_app_meta_data` can't be changed by the user, but claims are stale until the token refreshes, so Functions read `role` from `profiles`.
5. New-user trigger: `handle_new_user()` is `security definer` with `set search_path = ''`, inserts the profile with role `user`. A failing trigger blocks sign-ups, so test it. Security-definer functions never live in an exposed schema.
6. **`super_admin` is assigned only by the owner**, by hand in the Supabase SQL editor (or a reviewed migration the owner runs). No app code, agent or Console proposal may grant it.
7. Service and secret keys bypass RLS: never in the browser, never used by our code.

## Review checklist
RLS enabled? Policies use `to authenticated` and `(select auth.uid())`? Can a user update `role`? Does the trigger default to `user`? Are migrations kept under `supabase/` (deny-listed in the Console)?

---
_Roster skill S34. Owner: `supabase-auth-engineer`. Shared by: `security-engineer`, `software-architect`. Source of truth: `docs/` (see `docs/decisions.md` first)._
