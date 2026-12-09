---
name: token-governance
description: "Govern tokens and supply chain: fine-grained PAT scope, expiry and rotation, branch protection on main, dependency review, secret scanning, and incident steps if a token leaks."
user-invocable: false
---

# Token and supply-chain governance

Decision D5: a fine-grained PAT, no GitHub App for now.

## The GitHub token
- Create it at GitHub → Settings → Developer settings → Fine-grained tokens. **Repository access: only `naomild/MiamiCoffeeShop`. Permissions: Contents read and write** (Metadata read is automatic). Nothing else.
- Set an **expiration** (for example 90 days). Put a rotation reminder in `docs/decisions.md` or the team calendar about 1 week before expiry.
- Store it only in the Netlify env var `GITHUB_TOKEN`, read only by the Approve Function. Never in the repo, the logs or the chat.

## If a token or key leaks
1. Revoke it immediately (GitHub, Claude Console, api.data.gov).
2. Create a new one and update the Netlify env var, then redeploy.
3. Review the `audit-log` store and the recent commits on `main`. `git revert` anything unexpected.
4. Record the incident in `docs/decisions.md`.

## Repo protections
- Branch protection on `main`: no force pushes, no branch deletion.
- Dependencies: pin versions with the lockfile, review new dependencies (`package.json` is deny-listed for the Console), and enable Dependabot alerts.
- Secret scanning: GitHub secret scanning plus Netlify's secrets controller, and a CI grep of `dist/`.
- Claude Console: set a monthly spend limit as a hard backstop for `ANTHROPIC_API_KEY`.

---
_Roster skill S27. Owner: `security-engineer`. Shared by: `orchestrator`, `netlify-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
