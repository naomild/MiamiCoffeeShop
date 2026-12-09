# GitHub REST: Git Data API (atomic multi-file commits)

**Sources:**
- Git trees (fetched 2026-12-09): https://docs.github.com/en/rest/git/trees
- Git commits: https://docs.github.com/en/rest/git/commits (this page wasn't re-fetched this session; the endpoint shapes below match the trees page's cross-references)
- Git references: https://docs.github.com/en/rest/git/refs (same note)

## Key facts from the trees page
- `POST /repos/{owner}/{repo}/git/trees` with `tree: [{path, mode, type, sha | content}]` and an optional `base_tree`.
  - `mode`: `100644` file, `100755` executable, `040000` subdirectory, `160000` submodule, `120000` symlink.
  - Use **either** `sha` **or** `content` for an entry, not both (that returns an error). `sha: null` deletes the path.
  - **With `base_tree`**, entries overwrite the base tree's same paths. **Without it**, every file not listed is treated as deleted in the next commit. Always pass `base_tree` for our edits.
  - Returns `201`. Errors: `403`, `404`, `409`, `422`.
- After creating a tree you must:
  1. Create a commit that points to it.
  2. Update the branch ref to that commit.
- `GET /repos/{owner}/{repo}/git/trees/{tree_sha}?recursive=1` is capped at 100,000 entries / 7 MB (`truncated: true` beyond that).
- Fine-grained token: **Contents: write** to create, **Contents: read** to get.

## The atomic commit flow (used when one proposal touches several files)
1. `GET /git/ref/heads/main` gives the head commit SHA. It must equal the proposal's `baseCommit`, or the proposal is stale.
2. `GET /git/commits/{head}` gives its `tree.sha`.
3. `POST /git/trees` with `base_tree: <tree.sha>` and an entry per changed file (`content`, or `sha: null` to delete).
4. `POST /git/commits` with `{ message, tree: <new tree sha>, parents: [head] }`.
5. `PATCH /git/refs/heads/main` with `{ sha: <new commit>, force: false }`. A non-fast-forward fails (422), so a concurrent change can't be overwritten.

Every file in the tree must pass the **path allow-list** before step 3 (see `knowledge/security-engineer`). Example: `examples/03-git-data-atomic-commit.ts`.
