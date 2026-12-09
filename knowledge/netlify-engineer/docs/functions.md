# Netlify Functions (v2 syntax), background functions and limits

**Sources** (fetched 2026-12-09):
- Get started: https://docs.netlify.com/build/functions/get-started/
- Overview: https://docs.netlify.com/build/functions/overview/
- Background Functions: https://docs.netlify.com/build/functions/background-functions/
- Sync time limit (60 s): see `docs/03-architecture.md`, which cites the Netlify limits page checked during the research round. Not re-fetched this session.

## Key facts
- Install `@netlify/functions` for the types. No other tooling is needed. `tsconfig.json` is read from the functions directory, the repo root or the base directory.
- Files live in `netlify/functions/`. Any of `hello.mts`, `hello/hello.mts` or `hello/index.mts` creates the function `hello`. If both `items.js` and `items.ts` exist, **the JS one is deployed** and the TS one is ignored.
- Handler shape: default export `async (req: Request, context: Context) => Response`, plus `export const config: Config = { path: "/hello" }`. `config` also sets `method`, `rateLimit` and `background`. Path params arrive in `context.params`, for example `/haiku/:topic` gives `context.params.topic`.
- Deployed functions are **immutable per deploy**. Rollback (publishing an older deploy) rolls the functions back too.
- **Background functions**:
  - Set `background: true` in `config` (or `[functions.NAME] background = true`, or use the legacy `-background` filename suffix).
  - The client immediately gets an empty **202**. The function runs **up to 15 minutes**.
  - On error, Netlify retries after 1 minute, then again 2 minutes later, so jobs must be **idempotent**.
  - No response streaming.
  - Available on credit-based plans, **including Free**.
- Synchronous functions: 60 s limit (see the source note above).

## What this means for MiamiCoffeeShop
- Our Functions:
  - `auth-login`, `auth-logout`
  - `agents-chat` (streams; must finish in 60 s)
  - `agents-job` (**background**: the long tool loop)
  - `proposals-*`, `approve`
  - `availability` (public GET, CDN-cached) and `availability-admin`
  - `nutrition-estimate` (staff-only, calls USDA)
- Name each function file `.mts`/`.ts`. Never leave a same-named `.js` beside it.
- Because background jobs can be retried, a job writes its progress to Blobs under its own `jobs/<id>` key and checks it before redoing work (see `examples/03-background-job.ts`).
