# GitHub REST: repository contents (single-file read and commit)

**Source** (fetched 2026-12-09): https://docs.github.com/en/rest/repos/contents (API version 2026-03-10)

## Get repository content: `GET /repos/{owner}/{repo}/contents/{path}?ref=main`
- Returns a file object with base64 `content`, `encoding`, and the blob **`sha`** you need to update the file.
- Media types:
  - `application/vnd.github.raw+json`: the raw file.
  - `application/vnd.github.object+json`: a consistent object shape.
- Size limits:
  - **≤ 1 MB**: all features.
  - **1–100 MB**: only the `raw` or `object` media types; with `object`, `content` is `""` and `encoding` is `"none"`.
  - **> 100 MB**: not supported.
- Directories are capped at 1,000 files. Use the Git Trees API for more.
- Fine-grained token permission: **Contents: read**.

## Create or update file contents: `PUT /repos/{owner}/{repo}/contents/{path}`
- Body:
  - `message` (required)
  - `content` (required, **Base64**)
  - `sha`: **required when updating**; the blob SHA of the file being replaced
  - `branch` (defaults to the default branch)
  - optional `committer` and `author` objects, each with `name` and `email` both required, or GitHub returns a 422
- Status codes: `200` OK (updated), `201` Created, `404`, **`409` Conflict**, `422` Validation failed.
- The docs warn: don't run this endpoint and "Delete a file" **in parallel**; the requests conflict. Call them serially.
- Fine-grained token permission: **Contents: write**. Writing under `.github/workflows` also needs Workflows: write. We never grant that.

## What this means for Approve → commit
- One-file proposals (most `menu.json` edits) use this endpoint:
  1. GET the current `sha`.
  2. Check that it equals the `baseSha` stored with the proposal. If it changed, the proposal is stale: re-validate and ask staff to review again.
  3. PUT with `sha`.
- A `409` or `422` means someone else changed the file. Never retry blindly with a fresh `sha`, because that would overwrite their change.
- `branch: "main"` (decision D3). A commit message trailer records the proposal id and the approver.
- Example: `examples/02-contents-api-commit.ts`.
