/**
 * Example 3: commit SEVERAL approved files atomically (all or nothing) with the Git Data API.
 *
 * What good looks like:
 *  - head of main must equal the proposal's baseCommit (else stale)
 *  - every path passes the allow-list BEFORE any write
 *  - new tree uses base_tree (without it, unlisted files would be deleted)
 *  - commit with parents [head]; move the ref with force:false (no overwrite of a concurrent change)
 * Endpoints: https://docs.github.com/en/rest/git/trees , /git/commits , /git/refs
 *
 * Run: node knowledge/agent-console-engineer/examples/03-git-data-atomic-commit.ts
 */
import assert from "node:assert/strict";

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
const BASE = "https://api.github.com/repos/naomild/MiamiCoffeeShop";
const ALLOWED = [/^data\/menu\.json$/, /^public\/images\/menu\/[a-z0-9-]+\.(webp|jpg|png)$/, /^src\/(components|styles|i18n)\/[A-Za-z0-9/_.-]+$/];

export async function commitFiles(opts: {
  fetch: Fetch; token: string; baseCommit: string; message: string;
  files: { path: string; content: string | null }[]; // null = delete
}): Promise<string> {
  for (const f of opts.files) {
    if (f.path.includes("..") || !ALLOWED.some((re) => re.test(f.path))) throw new Error(`path not allowed: ${f.path}`);
  }
  const h = { Accept: "application/vnd.github+json", Authorization: `Bearer ${opts.token}`, "X-GitHub-Api-Version": "2026-03-10", "Content-Type": "application/json" };
  const call = async (method: string, path: string, body?: object) => {
    const r = await opts.fetch(`${BASE}${path}`, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}`);
    return r.json() as Promise<any>;
  };

  const ref = await call("GET", "/git/ref/heads/main");
  const head: string = ref.object.sha;
  if (head !== opts.baseCommit) throw new Error("stale proposal: main moved");
  const commit = await call("GET", `/git/commits/${head}`);
  const tree = await call("POST", "/git/trees", {
    base_tree: commit.tree.sha,
    tree: opts.files.map((f) => f.content === null
      ? { path: f.path, mode: "100644", type: "blob", sha: null }
      : { path: f.path, mode: "100644", type: "blob", content: f.content }),
  });
  const newCommit = await call("POST", "/git/commits", { message: opts.message, tree: tree.sha, parents: [head] });
  await call("PATCH", "/git/refs/heads/main", { sha: newCommit.sha, force: false });
  return newCommit.sha;
}

// ---- self-check with a fake GitHub ----
const calls: { method: string; url: string; body?: any }[] = [];
const fake: Fetch = async (url, init = {}) => {
  const method = init.method ?? "GET";
  const body = init.body ? JSON.parse(String(init.body)) : undefined;
  calls.push({ method, url, body });
  if (url.endsWith("/git/ref/heads/main")) return Response.json({ object: { sha: "head1" } });
  if (url.endsWith("/git/commits/head1")) return Response.json({ sha: "head1", tree: { sha: "tree1" } });
  if (url.endsWith("/git/trees")) return Response.json({ sha: "tree2" }, { status: 201 });
  if (url.endsWith("/git/commits")) return Response.json({ sha: "commit2" }, { status: 201 });
  if (url.endsWith("/git/refs/heads/main")) return Response.json({ object: { sha: body.sha } });
  return new Response("not found", { status: 404 });
};

const sha = await commitFiles({
  fetch: fake, token: "test-token", baseCommit: "head1", message: "Add guava pastelito + photo",
  files: [
    { path: "data/menu.json", content: '{"items":[]}\n' },
    { path: "public/images/menu/pastelito-guava.webp", content: "<binary as base64 in real use>" },
  ],
});
assert.equal(sha, "commit2");
const treeCall = calls.find((c) => c.url.endsWith("/git/trees"))!;
assert.equal(treeCall.body.base_tree, "tree1", "base_tree must be set or other files get deleted");
assert.equal(treeCall.body.tree.length, 2);
assert.deepEqual(calls.find((c) => c.url.endsWith("/git/commits") && c.method === "POST")!.body.parents, ["head1"]);
assert.deepEqual(calls.at(-1)!.body, { sha: "commit2", force: false });

calls.length = 0;
await assert.rejects(commitFiles({ fetch: fake, token: "t", baseCommit: "head1", message: "x", files: [{ path: "netlify.toml", content: "" }] }), /path not allowed/);
await assert.rejects(commitFiles({ fetch: fake, token: "t", baseCommit: "head1", message: "x", files: [{ path: "src/components/../../netlify/functions/x.ts", content: "" }] }), /path not allowed/);
assert.equal(calls.length, 0, "no API call before the allow-list passes");
await assert.rejects(commitFiles({ fetch: fake, token: "t", baseCommit: "old", message: "x", files: [{ path: "data/menu.json", content: "{}" }] }), /stale/);
console.log("03-git-data-atomic-commit: OK");
