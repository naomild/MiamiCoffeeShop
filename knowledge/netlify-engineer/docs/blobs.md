# Netlify Blobs

**Source** (fetched 2026-12-09): https://docs.netlify.com/build/data-and-storage/netlify-blobs/

## API we use (from `@netlify/blobs`)
- `getStore("name")` or `getStore({ name, consistency: "strong" })`.
- `store.get(key, { consistency, type })`. `type` is one of `text` (default), `json`, `arrayBuffer`, `blob` or `stream`.
- `store.getWithMetadata(key, { consistency, etag, type })` returns the data with its metadata and ETag.
- `store.set(key, value, { metadata, onlyIfMatch, onlyIfNew })` and `store.setJSON(key, value, { metadata, onlyIfMatch, onlyIfNew })` resolve to `{ modified, etag }`.
  - `onlyIfMatch: etag` writes only if the entry exists **and** its ETag still matches (compare-and-swap).
  - `onlyIfNew: true` writes only if the key doesn't exist.
- `store.list({ prefix, directories, paginate })` returns `{ blobs: [{ key, etag }], directories }`.
- `store.delete(key)`.

## Consistency
- The default is **eventual**: data is stored in one region and cached at the edge. New blobs are visible immediately. Updates and deletes reach every edge **within 60 seconds**.
- Use `consistency: "strong"` (per store or per read) when updates must be visible at once. It is slower.
- The Netlify CLI always uses strong consistency.

## Limits and gotchas
- Store names can't contain `/` or `:` and are at most 64 bytes.
- Keys: not empty, can't start with `/`, at most **600 bytes**.
- Objects up to **5 GB**. Metadata up to **2 KB**.
- **Last write wins.** The docs say Blobs has no built-in concurrency control. Use `onlyIfMatch` / `onlyIfNew` to build your own.
- Local dev (`netlify dev`) uses a sandboxed local store. You can't read production data locally.
- Go functions can't use Blobs. Deleting a deploy deletes only deploy-specific stores; site stores need your own expiry logic.
- Writing to site-wide stores with `@netlify/blobs` ≤ 6.5.0 and then upgrading loses access to that data until you migrate (`netlify recipes blobs-migrate NAME`). **Pin a current version from the start.**

## What this means for MiamiCoffeeShop
| Store | Keys | Consistency |
|---|---|---|
| `availability` | `2026-12-09` (the date in Miami time, as in docs/03 §3.5 `store.setJSON(today, value)`) | strong reads for staff writes; the public endpoint relies on the 30 s CDN cache |
| `sessions` | `s/<sessionId>` | strong |
| `ratelimit` | `rl/<bucket>/<ip-hash>/<window>` | strong + `onlyIfMatch` (example 02) |
| `agent-jobs` | `jobs/<jobId>` | strong (polled every 2–3 s) |
| `chats`, `proposals` | `<id>` | strong |
| `fdc-cache` | `<fdcId>` | eventual is fine (values never change) |

Store names follow docs/03 and docs/04 (`availability`, `sessions`, `ratelimit`, `agent-jobs`, `fdc-cache`). `chats` and `proposals` are names proposed here; confirm with software-architect before using.
- Expire old keys yourself: a cleanup step in `POST /api/staff/availability`, or a TTL check on read.
