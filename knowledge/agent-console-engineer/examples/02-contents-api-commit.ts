/**
 * Example 2: commit ONE approved file to main with the Contents API.
 *
 * What good looks like:
 *  - read the current blob sha first and compare it to the sha the proposal was based on
 *    (stale proposal -> stop, don't overwrite someone else's change)
 *  - PUT with message, base64 content, sha and branch "main"
 *  - treat 409/422 as a conflict, never retry with a fresh sha
 *  - the token comes from the server environment and is never logged
 * Endpoints: https://docs.github.com/en/rest/repos/contents
 *
 * Run: node knowledge/agent-console-engineer/examples/02-contents-api-commit.ts
 */
import assert from "node:assert/strict";

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
const API = "https://api.github.com";
const REPO = "naomild/MiamiCoffeeShop";

export async function commitFile(opts: {
  fetch: Fetch; token: string; path: string; newText: string; baseSha: string;
  message: string; proposalId: string; approvedBy: string;
}): Promise<{ commitSha: string }> {
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${opts.token}`,
    "X-GitHub-Api-Version": "2026-03-10",
  };
  const url = `${API}/repos/${REPO}/contents/${opts.path.split("/").map(encodeURIComponent).join("/")}`;

  const cur = await opts.fetch(`${url}?ref=main`, { headers });
  if (!cur.ok) throw new Error(`read failed: ${cur.status}`);
  const { sha } = (await cur.json()) as { sha: string };
  if (sha !== opts.baseSha) throw new Error("stale proposal: file changed since it was proposed");

  const res = await opts.fetch(url, {
    method: "PUT",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: `${opts.message}\n\nProposal: ${opts.proposalId}\nApproved-by: ${opts.approvedBy}`,
      content: Buffer.from(opts.newText, "utf8").toString("base64"),
      sha,
      branch: "main",
    }),
  });
  if (res.status === 409 || res.status === 422) throw new Error(`conflict: ${res.status}`);
  if (!res.ok) throw new Error(`commit failed: ${res.status}`);
  const body = (await res.json()) as { commit: { sha: string } };
  return { commitSha: body.commit.sha };
}

// ---- self-check with a fake GitHub (no network, no real token) ----
function fakeGitHub(currentSha: string, putStatus = 200) {
  const calls: { method: string; url: string; body?: any; auth?: string }[] = [];
  const fetch: Fetch = async (url, init = {}) => {
    const method = init.method ?? "GET";
    const h = init.headers as Record<string, string>;
    calls.push({ method, url, body: init.body ? JSON.parse(String(init.body)) : undefined, auth: h.Authorization });
    if (method === "GET") return Response.json({ sha: currentSha, path: "data/menu.json" });
    return Response.json({ commit: { sha: "c0ffee" } }, { status: putStatus });
  };
  return { fetch, calls };
}

const gh = fakeGitHub("abc123");
const out = await commitFile({
  fetch: gh.fetch, token: "test-token", path: "data/menu.json", newText: '{"ok":true}\n',
  baseSha: "abc123", message: "Menu: cafecito $2.00", proposalId: "prop_42", approvedBy: "staff",
});
assert.equal(out.commitSha, "c0ffee");
assert.equal(gh.calls[0].url, "https://api.github.com/repos/naomild/MiamiCoffeeShop/contents/data/menu.json?ref=main");
const put = gh.calls[1];
assert.equal(put.method, "PUT");
assert.equal(put.body.sha, "abc123");
assert.equal(put.body.branch, "main");
assert.equal(Buffer.from(put.body.content, "base64").toString("utf8"), '{"ok":true}\n');
assert.match(put.body.message, /Proposal: prop_42/);

// stale proposal: file changed after the proposal was made -> no PUT
const stale = fakeGitHub("zzz999");
await assert.rejects(commitFile({ fetch: stale.fetch, token: "t", path: "data/menu.json", newText: "{}", baseSha: "abc123", message: "m", proposalId: "p", approvedBy: "s" }), /stale/);
assert.equal(stale.calls.length, 1);

// conflict from GitHub -> surfaced, not retried
const conflict = fakeGitHub("abc123", 409);
await assert.rejects(commitFile({ fetch: conflict.fetch, token: "t", path: "data/menu.json", newText: "{}", baseSha: "abc123", message: "m", proposalId: "p", approvedBy: "s" }), /conflict: 409/);
assert.equal(conflict.calls.length, 2);
console.log("02-contents-api-commit: OK");
