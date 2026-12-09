# GitHub fine-grained personal access tokens

**Sources** (fetched 2026-12-09):
- Managing your personal access tokens: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- Endpoint permissions: from the Contents and Git trees endpoint pages (see `knowledge/agent-console-engineer/docs/github-*.md`)

## Key facts
- PATs authenticate **as you**, with your own access, limited further by the token's permissions. A token can't grant more than its owner has.
- GitHub recommends **fine-grained** tokens over classic ones. They:
  - are limited to **one resource owner**
  - can be limited to **specific repositories**
  - have specific per-area permissions instead of broad scopes
- GitHub suggests a **GitHub App** for organizations or long-lived integrations (D5 chose a PAT for now; the reasons are in `docs/decisions.md`).
- You can have at most 50 fine-grained tokens. You can choose an **expiration** (org policies may cap the lifetime).
- "Personal access tokens are like passwords." Store them as secrets, never in code.
- Permissions our endpoints need:
  - Get contents and Get tree: **Contents: read**.
  - Create/update file contents and Create tree: **Contents: write**. Files under `.github/workflows` also need **Workflows: write**, which we never grant.

## What this means for MiamiCoffeeShop (D5)
- Token settings:
  - resource owner `naomild`
  - repository access: **only** `naomild/MiamiCoffeeShop`
  - permissions: **Contents: Read and write** (Metadata: read is added automatically) and nothing else
  - expiration: 90 days, with a calendar reminder to rotate
- Store it as the Netlify env var `GITHUB_TOKEN`. On the Free plan there's no scope choice (see `knowledge/netlify-engineer/docs/environment-variables.md`), so the build must never read it.
- If it leaks: revoke it on GitHub at once, create a new one, update Netlify, redeploy, then review recent commits on `main`.
