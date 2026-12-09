/**
 * Build step for the Agent Console (docs/04-agent-console-and-security.md §4.1).
 *
 * Reads the YAML frontmatter of every .claude/agents/*.md file and writes
 * public/agents.json: the public list the Console shows (name, model, personality, skills).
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

type PublicAgent = {
  id: string;
  name: string;
  description: string;
  personality: string;
  model: string;
  skills: string[];
};

const ROOT = resolve(process.argv[2] ?? ".");
const AGENTS_DIR = join(ROOT, ".claude/agents");
const SKILLS_DIR = join(ROOT, ".claude/skills");
const OUT = join(ROOT, "public/agents.json");
const MODELS = new Set(["opus", "sonnet", "haiku", "inherit"]);

/** Split "Agent(a, b), Read, Grep" on top-level commas only (not inside parentheses). */
export function splitList(value: unknown): string[] {
  if (value == null) return [];
  if (Array.isArray(value)) return value.map(String).map((s) => s.trim()).filter(Boolean);
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of String(value)) {
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out.filter(Boolean);
}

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

  agents.push({
    id: name,
    name,
    description,
    personality: String(fm.personality ?? "").trim() || description,
    model,
    skills,
  });
}

if (errors.length) {
  console.error("build-agents: failed\n - " + errors.join("\n - "));
  process.exit(1);
}

mkdirSync(join(ROOT, "public"), { recursive: true });
writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), agents }, null, 2) + "\n");
console.log(`build-agents: wrote ${agents.length} agents to ${OUT}`);
