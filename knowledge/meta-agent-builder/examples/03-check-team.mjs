// Example 3: validate the whole team — agents, skills, and knowledge folders — the way
// scripts/build-agents.ts and Claude Code will read them.
// Needs: npm i js-yaml   Run: node knowledge/meta-agent-builder/examples/03-check-team.mjs [repoRoot]
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "js-yaml";

const root = process.argv[2] ?? fileURLToPath(new URL("../../../", import.meta.url));
const problems = [];
const bad = (msg) => problems.push(msg);

function frontmatter(file) {
  const text = readFileSync(file, "utf8");
  if (!text.startsWith("---\n")) { bad(`${file}: opening --- is not the first line (Claude Code would skip it)`); return [{}, text]; }
  const end = text.indexOf("\n---\n", 4);
  return [load(text.slice(4, end)) ?? {}, text.slice(end + 5)];
}

// Skills
const skillDir = join(root, ".claude/skills");
const skills = new Set(readdirSync(skillDir).filter((d) => statSync(join(skillDir, d)).isDirectory()));
for (const s of skills) {
  const file = join(skillDir, s, "SKILL.md");
  if (!existsSync(file)) { bad(`${s}: missing SKILL.md`); continue; }
  const [fm, body] = frontmatter(file);
  if (fm.name !== s) bad(`${s}: name "${fm.name}" doesn't match folder`);
  if (!fm.description) bad(`${s}: no description`);
  if ((fm.description ?? "").length + (fm.when_to_use ?? "").length > 1536) bad(`${s}: description over 1,536 chars`);
  if (fm["disable-model-invocation"] === true) bad(`${s}: disable-model-invocation blocks preloading into agents`);
  if (body.split("\n").length > 500) bad(`${s}: SKILL.md over 500 lines`);
}

// Agents
const agentDir = join(root, ".claude/agents");
const names = new Set();
const KNOWN_TOOLS = /^(Read|Grep|Glob|Edit|Write|Bash|TodoWrite|WebFetch|WebSearch|Agent(\(.*\))?)$/;
for (const f of readdirSync(agentDir).filter((f) => f.endsWith(".md"))) {
  const [fm, body] = frontmatter(join(agentDir, f));
  const id = fm.name ?? f;
  if (!fm.name || !fm.description) bad(`${f}: name and description are required`);
  if (fm.name?.includes(":")) bad(`${f}: ':' is reserved for plugin scopes`);
  if (names.has(fm.name)) bad(`${f}: duplicate name ${fm.name}`);
  names.add(fm.name);
  if (!["opus", "sonnet", "haiku", "fable", "inherit"].includes(fm.model) && !/^claude-/.test(fm.model ?? "")) bad(`${id}: unexpected model ${fm.model}`);
  const tools = String(fm.tools ?? "").split(/,\s*(?![^(]*\))/).map((t) => t.trim()).filter(Boolean);
  for (const t of tools) if (!KNOWN_TOOLS.test(t)) bad(`${id}: unknown tool "${t}"`);
  const canSpawn = tools.some((t) => t.startsWith("Agent"));
  if (canSpawn !== (fm.name === "orchestrator")) bad(`${id}: only the orchestrator may have the Agent tool`);
  for (const s of fm.skills ?? []) if (!skills.has(s)) bad(`${id}: skill "${s}" doesn't exist`);
  if (!fm.personality) bad(`${id}: personality missing (build-agents.ts needs it)`);
  // Knowledge folder + the "Before you answer" rule
  const k = join(root, "knowledge", id);
  for (const sub of ["docs", "examples"]) {
    const dir = join(k, sub);
    if (!existsSync(dir) || readdirSync(dir).length === 0) bad(`${id}: knowledge/${id}/${sub}/ is missing or empty`);
  }
  if (existsSync(join(k, "docs"))) for (const d of readdirSync(join(k, "docs"))) {
    if (!/https:\/\//.test(readFileSync(join(k, "docs", d), "utf8"))) bad(`${id}: knowledge/${id}/docs/${d} has no source link`);
  }
  if (!/^## Before you answer$/m.test(body) || !body.includes(`knowledge/${id}/`)) bad(`${id}: no "## Before you answer" section pointing at knowledge/${id}/`);
}

for (const p of problems) console.log("✗", p);
console.log(`03-check-team: ${names.size} agents, ${skills.size} skills, ${problems.length} problem(s)`);
process.exit(problems.length ? 1 : 0);
