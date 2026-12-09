/**
 * Build step for the Agent Console (docs/04-agent-console-and-security.md §4.1).
 *
 * Reads the YAML frontmatter of every .claude/agents/*.md file and writes
 * public/agents.json: the public list the Console shows (name, role, model, personality, skills,
 * and the file names in knowledge/<name>/).
 * System prompts and tool lists are NOT written: prompts stay server-side.
 *
 * Fails the build (exit 1) when:
 *  - a file has no frontmatter, or no name/description
 *  - two agents share a name
 *  - an agent lists a skill with no .claude/skills/<skill>/SKILL.md
 *  - the model isn't one of opus | sonnet | haiku | inherit
 *
 * Run: node scripts/build-agents.ts   (Node 22.18+ strips TypeScript types natively)
 * Dependency: js-yaml
 */
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { load as parseYaml } from "js-yaml";
import { splitList, roleFrom, displayNameFrom, GROUPS } from "./build-agents-lib.ts";

export { splitList };

type PublicAgent = {
  id: string;
  name: string;
  displayName: string;
  role: string;
  group: string;
  color: string;
  description: string;
  personality: string;
  model: string;
  skills: string[];
  knowledge: string[];
};

const ROOT = resolve(process.argv[2] ?? ".");
const AGENTS_DIR = join(ROOT, ".claude/agents");
const SKILLS_DIR = join(ROOT, ".claude/skills");
const OUT = join(ROOT, "public/agents.json");
const MODELS = new Set(["opus", "sonnet", "haiku", "inherit"]);

function readFrontmatter(file: string): Record<string, unknown> {
  const text = readFileSync(file, "utf8");
  if (!text.startsWith("---\n")) throw new Error(`${file}: frontmatter must start on line 1`);
  const end = text.indexOf("\n---", 4);
  if (end < 0) throw new Error(`${file}: frontmatter is not closed`);
  const data = parseYaml(text.slice(4, end));
  if (!data || typeof data !== "object") throw new Error(`${file}: frontmatter is empty`);
  return data as Record<string, unknown>;
}

function listAgentFiles(dir: string): string[] {
  // Claude Code scans .claude/agents recursively.
  return readdirSync(dir).flatMap((entry) => {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) return listAgentFiles(p);
    return entry.endsWith(".md") ? [p] : [];
  });
}

/** File names (not contents) of knowledge/<agent>/docs and examples, for the Console's "knows" list. */
function listKnowledge(dir: string, prefix: string): string[] {
  return ["docs", "examples"].flatMap((sub) => {
    const d = join(dir, sub);
    if (!existsSync(d)) return [];
    return readdirSync(d).filter((f) => !f.startsWith(".") && statSync(join(d, f)).isFile()).sort().map((f) => `${prefix}/${sub}/${f}`);
  });
}

const errors: string[] = [];
const agents: PublicAgent[] = [];
const seen = new Set<string>();

for (const file of listAgentFiles(AGENTS_DIR).sort()) {
  let fm: Record<string, unknown>;
  try {
    fm = readFrontmatter(file);
  } catch (e) {
    errors.push(String((e as Error).message));
    continue;
  }
  const name = String(fm.name ?? "").trim();
  const description = String(fm.description ?? "").trim();
  if (!name || !description) errors.push(`${file}: name and description are required`);
  if (name.includes(":")) errors.push(`${file}: name must not contain ':'`);
  if (seen.has(name)) errors.push(`${file}: duplicate agent name '${name}'`);
  seen.add(name);

  const model = String(fm.model ?? "inherit").trim();
  if (!MODELS.has(model)) errors.push(`${file}: unsupported model '${model}'`);

  const skills = splitList(fm.skills);
  for (const s of skills) {
    if (!existsSync(join(SKILLS_DIR, s, "SKILL.md"))) errors.push(`${file}: skill '${s}' has no .claude/skills/${s}/SKILL.md`);
  }

  const personality = String(fm.personality ?? "").trim() || description;
  const knowledgeDir = join(ROOT, "knowledge", name);
  const knowledge = existsSync(knowledgeDir) ? listKnowledge(knowledgeDir, `knowledge/${name}`) : [];
  agents.push({
    id: name,
    name,
    displayName: displayNameFrom(name, personality),
    role: roleFrom(description),
    group: GROUPS[name] ?? "Team",
    color: String(fm.color ?? "orange").trim(),
    description,
    personality,
    model,
    skills,
    knowledge,
  });
}

if (errors.length) {
  console.error("build-agents: failed\n - " + errors.join("\n - "));
  process.exit(1);
}

mkdirSync(join(ROOT, "public"), { recursive: true });
writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), agents }, null, 2) + "\n");
console.log(`build-agents: wrote ${agents.length} agents to ${OUT}`);
