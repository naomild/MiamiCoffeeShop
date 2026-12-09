# Netlify rate limiting (code-based rules)

**Source** (fetched 2026-12-09): https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/

## Key facts
- Basic rate limiting is available on all plans.

| | Free / Starter / Personal | Pro / Enterprise | Enterprise with HP Edge |
|---|---|---|---|
| Code-based rules | **2 per project** | 5 per project | 100 per project |
| Aggregation | per domain and IP | per domain and IP | more options |
| UI rules, advanced targeting | – | – | ✓ |

- A rule lives in a Function's (or Edge Function's) `config.rateLimit`:
  ```ts
  rateLimit: { windowLimit: 100, windowSize: 60, aggregateBy: ["ip", "domain"] }
  ```
  - `windowSize` is in seconds, **maximum 180**.
  - Requests over the limit get a **429**, or a rewrite with `action: "rewrite", to: "/page.html"`.

## What this means for MiamiCoffeeShop (decision D4)
- Our two Netlify rules:
  1. `auth-login`: for example 10 per 60 s per IP.
  2. `agents-chat`: for example 20 per 60 s per IP.
- Everything else (jobs, approve, staff availability writes, nutrition estimates) uses **Blobs counters** (`examples/02-blobs-rate-counter.ts`).
- The public availability GET relies on its 30 s CDN cache.
- A third `rateLimit` block would go over the Free limit. The build/deploy check must count `rateLimit` configs and fail above 2.
