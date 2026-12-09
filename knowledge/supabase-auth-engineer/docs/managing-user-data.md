# Supabase Auth: managing user data (profiles table and trigger)

Source (fetched 2026-12-09 via the Supabase docs search): https://supabase.com/docs/guides/auth/managing-user-data

## Key facts
- The `auth` schema is not exposed to the API. Create `public.profiles` with `id uuid not null references auth.users on delete cascade, primary key (id)`, enable RLS, and grant only the privileges needed.
- Create a profile on sign-up with a trigger:
  - `create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$ begin insert into public.profiles (id, ...) values (new.id, ...); return new; end; $$;`
  - `create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();`
- "If the trigger fails, it could block signups, so test your code thoroughly."
- Deleting a user does not sign them out: their JWT stays valid until it expires.

## For MiamiCoffeeShop
- Our profile adds `role` (default `user`). The trigger must never set a privileged role. `super_admin` is set by the owner by hand.
- Because a deleted user's token stays valid until expiry, the Function that checks the role in `profiles` also gives us the "no profile, no access" rule.
