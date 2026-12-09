/**
 * Example 2: a fixed-window rate limit counter in Netlify Blobs (for the endpoints that
 * don't get one of our 2 Free-plan Netlify rules: jobs, approve, staff availability, nutrition).
 *
 * What good looks like:
 *  - key = bucket + hashed IP + window number; no raw IPs stored
 *  - compare-and-swap with getWithMetadata + setJSON({ onlyIfMatch }) / ({ onlyIfNew })
 *    because Blobs is "last write wins" otherwise
 *  - strong consistency for reads
 *  - fail CLOSED after a few lost races (treat as limited), never loop forever
 * API: https://docs.netlify.com/build/data-and-storage/netlify-blobs/
 * In the Function: import { getStore } from "@netlify/blobs";
 *                  const store = getStore({ name: "ratelimit", consistency: "strong" });
 *
 * Run: node knowledge/netlify-engineer/examples/02-blobs-rate-counter.ts
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

// The subset of the @netlify/blobs Store API this example uses.
interface Store {
  getWithMetadata(key: string, o: { type: "json"; consistency?: "strong" }): Promise<{ data: any; etag: string } | null>;
  setJSON(key: string, v: unknown, o: { onlyIfMatch?: string; onlyIfNew?: boolean }): Promise<{ modified: boolean; etag?: string }>;
}

export async function hit(store: Store, bucket: string, ip: string, limit: number, windowSec: number, now = Date.now()) {
  const win = Math.floor(now / 1000 / windowSec);
  const ipHash = createHash("sha256").update(ip).digest("hex").slice(0, 16);
  const key = `rl/${bucket}/${ipHash}/${win}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const cur = await store.getWithMetadata(key, { type: "json", consistency: "strong" });
    const count = (cur?.data?.count ?? 0) + 1;
    if (count > limit) return { allowed: false, count: count - 1 };
    const res = cur
      ? await store.setJSON(key, { count }, { onlyIfMatch: cur.etag })
      : await store.setJSON(key, { count }, { onlyIfNew: true });
    if (res.modified) return { allowed: true, count };
    // lost a race with a concurrent request: read again
  }
  return { allowed: false, count: limit }; // fail closed
}

// ---- in-memory fake that honors onlyIfMatch / onlyIfNew like Blobs ----
function memoryStore(): Store & { raw: Map<string, { data: any; etag: string }> } {
  const raw = new Map<string, { data: any; etag: string }>();
  let n = 0;
  return {
    raw,
    async getWithMetadata(key) { const v = raw.get(key); return v ? { data: structuredClone(v.data), etag: v.etag } : null; },
    async setJSON(key, v, o) {
      const cur = raw.get(key);
      if (o.onlyIfNew && cur) return { modified: false };
      if (o.onlyIfMatch && cur?.etag !== o.onlyIfMatch) return { modified: false };
      const etag = `"e${++n}"`; raw.set(key, { data: v, etag }); return { modified: true, etag };
    },
  };
}

const store = memoryStore();
const t = Date.UTC(2026, 11, 9, 15, 0, 5);
for (let i = 1; i <= 5; i++) assert.deepEqual(await hit(store, "approve", "203.0.113.7", 5, 60, t), { allowed: true, count: i });
assert.equal((await hit(store, "approve", "203.0.113.7", 5, 60, t)).allowed, false, "6th request in the window is blocked");
assert.equal((await hit(store, "approve", "198.51.100.2", 5, 60, t)).allowed, true, "other IPs are independent");
assert.equal((await hit(store, "approve", "203.0.113.7", 5, 60, t + 60_000)).allowed, true, "next window resets");
assert.ok([...store.raw.keys()].every((k) => !k.includes("203.0.113.7")), "raw IPs are never stored");

// concurrent requests: compare-and-swap must not lose increments
const s2 = memoryStore();
const results = await Promise.all(Array.from({ length: 4 }, () => hit(s2, "jobs", "192.0.2.1", 10, 60, t)));
assert.equal([...s2.raw.values()][0].data.count, results.filter((r) => r.allowed).length);
console.log("02-blobs-rate-counter: OK");
