# Supabase Auth: redirect URLs

Source (fetched 2026-12-09 via the Supabase docs search): https://supabase.com/docs/guides/auth/redirect-urls

## Key facts
- `redirectTo` must match the Redirect URLs allow list (Dashboard > Authentication > URL Configuration).
- The Site URL is the default redirect when no `redirectTo` is given. Change it from `http://localhost:3000` to the production URL. It is critical for email confirmations and password resets.
- Wildcards: `*` matches without separators (`.` and `/`); `**` matches anything. Recommendation: exact paths in production, globstar only for local development and previews.
- Netlify: set the Site URL to the official site URL, and add `http://localhost:3000/**` and `https://**--my_org.netlify.app/**` for local and deploy previews (replace `my_org` with the real Netlify site name).
- On failure the user is still redirected; error details are in the URL fragment (`error_code`, `error_description`).

## For MiamiCoffeeShop
- Production: exact paths (login return, update-password). Previews: the `**--<site>.netlify.app/**` pattern, only if previews need sign-in. The Vite dev port may differ from 3000: use the real one.
