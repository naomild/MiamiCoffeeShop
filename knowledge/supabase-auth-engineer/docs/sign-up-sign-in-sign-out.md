# Supabase Auth: sign up, sign in, sign out (supabase-js)

Sources (fetched 2026-12-09 via the Supabase docs search):
- https://supabase.com/docs/reference/javascript/auth-signup
- https://supabase.com/docs/reference/javascript/auth-signinwithpassword
- https://supabase.com/docs/reference/javascript/auth-signout

## Key facts
- `signUp` "creates a new user". If an account already exists you may get an error that attempts to hide this. It supports PKCE for email sign-ups; PKCE cannot be used when autoconfirm is enabled.
  - `supabase.auth.signUp({ email, password })`
  - redirect after confirming: `options: { emailRedirectTo: 'https://example.com/welcome' }`
  - user metadata: `options: { data: { ... } }`
- `supabase.auth.signInWithPassword({ email, password })` returns `{ data, error }`. The error may not distinguish "account does not exist", "wrong email or password" or "social-login only account". Show one generic message.
- `signOut` in the browser removes the user from the browser session, clears the localStorage items and fires `"SIGNED_OUT"`.
  - "There is no way to revoke a user's access token jwt until it expires. It is recommended to set a shorter expiry on the jwt."
  - Default scope is `'global'` (every device). `{ scope: 'local' }` signs out only the current session and is recommended for most apps. `{ scope: 'others' }` fires no SIGNED_OUT event.

## For MiamiCoffeeShop
- Use `signOut({ scope: 'local' })` for the Log out button. Server Functions must still check the role on every request, because a signed-out token stays valid until it expires.
