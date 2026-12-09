/**
 * Example 3: a background function that is safe to retry.
 *
 * What good looks like:
 *  - config.background = true -> caller gets 202 at once; the job may run up to 15 min
 *  - Netlify retries a failed invocation (after 1 min, then 2 min), so the handler is
 *    idempotent: it records progress per step in Blobs and skips finished steps
 *  - the client polls a separate sync endpoint for jobs/<id> (background fns can't stream)
 * Docs: https://docs.netlify.com/build/functions/background-functions/
 *
 * Real file would be netlify/functions/agents-job.mts with:
 *   export const config: Config = { background: true, path: "/api/agents/job" };
 *   export default async (req: Request) => runJob(getStore({ name: "agent-jobs", consistency: "strong" }), (await req.json()).jobId, steps);
 *
 * Run: node knowledge/netlify-engineer/examples/03-background-job.ts
 */
import assert from "node:assert/strict";

interface Store { get(k: string, o: { type: "json" }): Promise<any>; setJSON(k: string, v: unknown): Promise<unknown> }
type Step = { name: string; run: () => Promise<unknown> };

export async function runJob(store: Store, jobId: string, steps: Step[]) {
  const key = `jobs/${jobId}`;
  const job = (await store.get(key, { type: "json" })) ?? { status: "queued", done: [] as string[], results: {} as Record<string, unknown> };
  if (job.status === "succeeded") return job; // a retry after success does nothing
  job.status = "running";
  await store.setJSON(key, job);
  try {
    for (const step of steps) {
      if (job.done.includes(step.name)) continue; // finished in an earlier attempt
      job.results[step.name] = await step.run();
      job.done.push(step.name);
      await store.setJSON(key, job); // checkpoint after every step
    }
    job.status = "succeeded";
  } catch (err) {
    job.status = "failed";
    job.error = String((err as Error).message).slice(0, 200); // no stack traces or content in Blobs
    await store.setJSON(key, job);
    throw err; // let Netlify retry
  }
  await store.setJSON(key, job);
  return job;
}

// ---- self-check: first attempt fails at step 2, the retry resumes without redoing step 1 ----
const mem = new Map<string, any>();
const store: Store = { async get(k) { return mem.has(k) ? structuredClone(mem.get(k)) : null; }, async setJSON(k, v) { mem.set(k, structuredClone(v)); } };
let step1Runs = 0, step2Runs = 0;
const steps: Step[] = [
  { name: "read-menu", run: async () => { step1Runs++; return "menu ok"; } },
  { name: "draft-proposal", run: async () => { step2Runs++; if (step2Runs === 1) throw new Error("Claude API overloaded"); return "prop_7"; } },
];
await assert.rejects(runJob(store, "job_1", steps), /overloaded/);
assert.equal(mem.get("jobs/job_1").status, "failed");
const job = await runJob(store, "job_1", steps); // Netlify's retry
assert.equal(job.status, "succeeded");
assert.equal(step1Runs, 1, "finished steps are not repeated on retry");
assert.equal(job.results["draft-proposal"], "prop_7");
await runJob(store, "job_1", steps);
assert.equal(step2Runs, 2, "a retry after success is a no-op");
console.log("03-background-job: OK");
