# Netlify environment variables, scopes and secrets

**Sources** (fetched 2026-12-09):
- Overview: https://docs.netlify.com/build/environment-variables/overview/
- Secrets Controller: https://docs.netlify.com/build/environment-variables/secrets-controller/

## Key facts
- Variables have a key, a **scope** and per-**deploy-context** values (Production, Deploy Previews, Branch deploys, Preview server, Local development).
- **Scopes (Builds, Functions, Runtime, Post processing) are a Pro and Enterprise feature.** By default a variable applies to **all** scopes.
- Variables set in `netlify.toml` live in the repo, **override** UI/CLI/API values, and **aren't available to Functions**. Never put secrets there. The docs recommend the UI, CLI or API "to avoid storing sensitive values in your repository."
- Keys: letters, digits and underscores, starting with a letter, up to 255 characters. Values up to 5,000 characters. Function values must also fit AWS Lambda's environment limits.
- **Secrets Controller** ("Contains secret values", `netlify env:set --secret`, or API `is_secret: true`):
  - Values become write-only.
  - Secrets "must be set to explicit deploy contexts and scopes".
  - Netlify **scans the repo and build output** (plaintext, base64 and URI-encoded) and **fails the build** if it finds a secret value.
  - "Smart detection" (automatic, no flagging needed) is listed for Personal, Pro and Enterprise.
- Changes are written to the team audit log.

## ⚠️ What this means for MiamiCoffeeShop (Free plan, decision D4)
- Our docs said the secrets (`ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `FDC_API_KEY`, `SESSION_SECRET`, `STAFF_PASSWORD_HASH`) are "Functions-scoped". **On Free we can't choose a scope**, so they are also visible to the build step.
  - The secrets are still safe if the **build never reads them** and nothing copies them into the bundle.
    - Never use a `VITE_` prefix: Vite exposes only `VITE_*` variables to client code.
    - Never read them in build scripts.
  - Keep the CI grep of `dist/` for `sk-ant-`, `github_pat_` and the FDC key.
  - Whether "Contains secret values" can be used on Free without scopes is **not stated** in these pages. Open question: try it in the UI, and if it works, use it (that gives build-failing secret scanning).
- Recorded in `docs/decisions.md` (open questions) and `docs/03-architecture.md`.
