/** Shared helpers for scripts/build-agents.ts and scripts/build-prompts.ts. */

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

/** "Agent Console engineer. Use to build …" → "Agent Console engineer" */
export function roleFrom(description: string): string {
  // Cut at ". Use …" (every agent description has one), not at "U.S. Spanish".
  const first = description.split(/\.\s+Use\b/)[0].replace(/\s*\(persona \w+\)/, "").replace(/\.$/, "").trim();
  return first.length <= 70 ? first : first.slice(0, 67).trimEnd() + "…";
}

/** "Sable: calm, exacting…" → "Sable" (any first name, accents included: "Lucía"); otherwise "software-architect" → "Software Architect". */
export function displayNameFrom(name: string, personality: string): string {
  const persona = /^(\p{Lu}\p{Ll}+):\s/u.exec(personality)?.[1];
  const title = name
    .split("-")
    .map((w) => (["ui", "ux", "pwa", "qa"].includes(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(" ");
  return persona ?? title;
}

/** Sidebar groups (docs/expert-roster.md). Unknown agents land in "Team". */
export const GROUPS: Record<string, string> = {
  orchestrator: "Lead",
  "meta-agent-builder": "Lead",
  "software-architect": "Engineering",
  "mobile-pwa-engineer": "Engineering",
  "agent-console-engineer": "Engineering",
  "netlify-engineer": "Engineering",
  "security-engineer": "Quality & security",
  "qa-engineer": "Quality & security",
  "ui-designer-apple-liquid-glass": "Design",
  "ux-designer-apple-hig": "Design",
  "menu-data-nutrition-steward": "Menu & content",
  "bilingual-content-editor": "Menu & content",
};
