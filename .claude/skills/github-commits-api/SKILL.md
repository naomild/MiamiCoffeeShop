---
name: github-commits-api
description: "Commit approved Agent Console proposals to GitHub main with a fine-grained PAT: Contents API for single files, Git Data API for atomic multi-file commits, conflict checks, commit trailers."
user-invocable: false
---

# GitHub REST API and Git (Approve → commit)

Sources: `docs/04-agent-console-and-security.md` §4.4–4.5, decisions D3/D5.

## Token (D5)
A fine-grained PAT limited to `naomild/MiamiCoffeeShop`, **Contents: Read and write** only, with an expiration date. Stored in the Netlify env var `GITHUB_TOKEN`, read only by the Approve Function. No GitHub App for now.

## Commit straight to `main` (D3): no PR step
- **One file:** `PUT /repos/{owner}/{repo}/contents/{path}` with `{ message, content: base64, sha: <current blob sha>, branch: "main" }`. The `sha` is the optimistic lock.
- **Several files atomically:** `GET /repos/{o}/{r}/git/ref/heads/main` → `POST /git/trees` (`base_tree` + entries) → `POST /git/commits` (`parents: [head]`) → `PATCH /git/refs/heads/main` (`sha`, `force: false`).
- Headers: `Authorization: Bearer $GITHUB_TOKEN`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version`.

## Approve rules
- Commit **the content stored in the proposal**, never content from the request body.
- Re-check the session, the proposal status and expiry, every path against the allow-list, and the schema validation.
- If `main` moved and any proposed file changed since `baseCommitSha`, reject as stale and ask the agent to redo the proposal.
- Commit message: `agent(<agent-id>): <summary>` plus the trailers `Approved-by: <staff label>` and `Proposal: <id>`. Log the commit SHA to `audit-log`.
- Branch protection on `main` (no force pushes, no deletion) stays on.

---
_Roster skill S23. Owner: `agent-console-engineer`. Shared by: `security-engineer`, `netlify-engineer`. Source of truth: `docs/` (see `docs/decisions.md` first)._
