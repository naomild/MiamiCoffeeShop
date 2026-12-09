# Netlify platform limits that shape the architecture

Sources (fetched 2026-12-09):
- Netlify, Functions overview and API: https://docs.netlify.com/build/functions/overview/ , https://docs.netlify.com/build/functions/api/
- Netlify, Background functions: https://docs.netlify.com/build/functions/background-functions/
- Netlify, Blobs: https://docs.netlify.com/build/data-and-storage/netlify-blobs/
- Netlify, Rate limiting: https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/
- Netlify, Environment variables: https://docs.netlify.com/build/environment-variables/overview/

(Full notes: `knowledge/netlify-engineer/docs/`.)

## Key facts
- Synchronous Functions: **60 s** execution. Background functions: **15 min**, immediate `202`, no response body, no streaming, retried after 1 and 2 minutes on failure (so they must be idempotent).
- Blobs: key-value with metadata; eventual consistency by default (propagates within 60 s), **strong** consistency opt-in per store or per call; **last write wins**, so use `onlyIfMatch` ETags for counters.
- Code-based `rateLimit` rules: **Free plan 2 per project**, Pro 5.
- **Environment variable scopes (Builds / Functions / Runtime) are a Pro/Enterprise feature.** On Free, every variable is available to builds and Functions alike.
- Custom headers in `netlify.toml` don't apply to Function responses; Functions set their own headers.

## What this means for MiamiCoffeeShop
- Anything that may take longer than ~50 s (multi-step agent work) goes to the background function + Blobs job record + polling.
- Because secrets can't be scoped to Functions on Free, the build must never read them, client code must never reference them (no `VITE_` prefix), and CI greps `dist/` for secret-looking strings. (Recorded as an open question in docs/decisions.md.)
