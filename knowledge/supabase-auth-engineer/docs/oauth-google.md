# Supabase Auth: signInWithOAuth and Google setup

Sources (fetched 2026-12-09 via the Supabase docs search):
- https://supabase.com/docs/reference/javascript/auth-signinwithoauth
- https://supabase.com/docs/guides/self-hosting/self-hosted-oauth (Google tab)

## signInWithOAuth
- `supabase.auth.signInWithOAuth({ provider: 'github' })`; with a redirect: `options: { redirectTo: 'https://example.com/welcome' }`. It supports PKCE. For Google use `provider: 'google'`.

## Google Cloud Console steps (from the self-hosted guide, Google tab)
1. Create or select a project, then APIs & services > OAuth consent screen (External app).
2. Credentials > Create Credentials > OAuth client ID > Web application.
3. Authorized redirect URIs: `https://<your-domain>/auth/v1/callback`.
4. Copy the client ID and client secret.

## The flow
App calls `signInWithOAuth`, the browser goes to Auth `/auth/v1/authorize`, the provider shows consent, the provider redirects to `/auth/v1/callback`, Auth exchanges the code and redirects to the Site URL or an allowed redirect URL.

## Hosted platform
- The callback is `https://<project-ref>.supabase.co/auth/v1/callback`, and the Google client ID and secret are entered in Dashboard > Authentication > Providers > Google (the digest says platform projects use the dashboard instead of environment variables).
- The Google client secret lives only in the Supabase dashboard, never in this repo or Netlify.

## OPEN FETCH ITEM
The dedicated page https://supabase.com/docs/guides/auth/social-login/auth-google was NOT returned by the docs search. Treat the hosted-platform Google steps above as "confirm on that page" until it is fetched.
