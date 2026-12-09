# Netlify custom headers

**Source** (fetched 2026-12-09): https://docs.netlify.com/manage/routing/headers/

## Key facts
- Two ways to set headers: a `_headers` file in the publish directory, or `[[headers]]` tables in `netlify.toml` (`for = "/path"`, `[headers.values]`).
- **Custom headers apply only to files Netlify serves from its own store.** They do **not** apply to responses from Functions, Edge Functions or proxies. **Functions must set their own headers** (CSP, `Cache-Control`, `X-Content-Type-Options`, and so on).
- Netlify ignores custom values for some headers. The list includes `Content-Length`, `Content-Encoding`, `Date`, `Location` (use redirects) and `Set-Cookie` (Netlify's cookie handling may override it).
- Paths support wildcards (`*`, anywhere in a segment) and `:placeholders` (only at the start of a segment). You can't mix the two in one segment.
- Multi-value headers in TOML: use a multi-line string. Netlify joins the values with commas.
- Headers are global for all deploy contexts. A per-context workaround copies a different `_headers` file in each context's build command.
- Basic-auth headers are Pro/Enterprise only. We use our own password gate (D4).

## What this means for MiamiCoffeeShop
- `netlify.toml` sets for `/*`:
  - a strict CSP (`default-src 'self'`; `connect-src 'self'`; `img-src 'self' data:`; `frame-ancestors 'none'`)
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy`
- Cache rules:
  - `/sw.js` and `/index.html`: `no-cache`
  - hashed `/assets/*`: one year, immutable
  - `/data/menu.json`: short, with revalidation
- **Every Function response** must also carry the security headers and its own `Cache-Control`. A shared `withSecurityHeaders()` helper keeps them consistent.
- Example: `examples/01-netlify.toml`, checked by `examples/01-check-netlify-toml.mjs`.
