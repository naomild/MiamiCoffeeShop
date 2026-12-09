# Supabase Auth: forgot password

Source (fetched 2026-12-09 via the Supabase docs search): https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail

## Key facts
- Send the email: `supabase.auth.resetPasswordForEmail(email, { redirectTo: 'https://example.com/update-password' })`. It supports PKCE.
- After the user follows the link and lands on `redirectTo`, listen with `supabase.auth.onAuthStateChange`. On the event `"PASSWORD_RECOVERY"`, call `supabase.auth.updateUser({ password: newPassword })`.
- `redirectTo` must be on the Redirect URLs allow list (see `redirect-urls.md`).

## For MiamiCoffeeShop
- The update-password page must be a real route in the site (and must not be cached by the service worker as a stale shell). Whether the email template needs changes is unverified: open fetch item.
