/** Build-time contract: every agent gets a prompt with its skills and knowledge; nothing secret goes public. */
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { buildPrompts } from "../scripts/build-prompts.ts";

execFileSync(process.execPath, ["scripts/build-agents.ts"], { stdio: "pipe" });
const publicAgents = JSON.parse(readFileSync("public/agents.json", "utf8")).agents as { id: string; skills: string[]; knowledge: string[]; model: string }[];
const bundle = buildPrompts();

describe("build", () => {
  it("lists all 12 agents publicly, without system prompts", () => {
    expect(publicAgents).toHaveLength(12);
    const raw = readFileSync("public/agents.json", "utf8");
    expect(raw).not.toContain("Before you answer");
    expect(raw).not.toMatch(/"system"|"tools"/);
  });
  it("builds a server-side prompt per agent with its skills and knowledge files", () => {
    for (const a of publicAgents) {
      const p = bundle.agents[a.id];
      expect(p, a.id).toBeDefined();
      for (const s of a.skills) expect(p.system, `${a.id} skill ${s}`).toContain(`.claude/skills/${s}/SKILL.md`);
      for (const k of a.knowledge) expect(p.system, `${a.id} ${k}`).toContain(k);
      expect(p.model).toBe(a.model);
    }
    expect(bundle.shared).toContain("docs/decisions.md");
  });
  it("docs/agent-brains.md matches every agent's name and model", () => {
    const md = readFileSync("docs/agent-brains.md", "utf8");
    const all = JSON.parse(readFileSync("public/agents.json", "utf8")).agents as { id: string; displayName: string; model: string; personality: string }[];
    for (const a of all) {
      const row = md.split("\n").find((l) => l.startsWith(`| \`${a.id}\` |`));
      expect(row, a.id).toBeDefined();
      const [, , name, model] = row!.split("|").map((c) => c.trim());
      expect(name, a.id).toBe(a.displayName);
      expect(model, a.id).toBe(a.model);
      expect(a.personality.startsWith(`${a.displayName}: `), `${a.id} personality starts with its name`).toBe(true);
    }
  });

  it("keeps the Free plan's 2 rateLimit rules", () => {
    const dir = "netlify/functions";
    const count = readdirSync(dir).filter((f) => /\.m?ts$/.test(f)).reduce((n, f) => n + (readFileSync(`${dir}/${f}`, "utf8").match(/rateLimit:/g)?.length ?? 0), 0);
    expect(count).toBe(2);
  });
});
