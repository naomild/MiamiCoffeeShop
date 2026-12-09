# Claude Code: skills

Sources (fetched 2026-12-09):
- Claude Code, Extend Claude with skills (Frontmatter reference, Add supporting files): https://code.claude.com/docs/en/skills
- Agent Skills spec: https://agentskills.io/

## Key facts
- A skill is a folder with `SKILL.md`: `.claude/skills/<skill-name>/SKILL.md` (project). The folder name (or `name`) becomes the `/command`.
- **All frontmatter fields are optional; `description` is recommended.** Put the key use case first: `description` + `when_to_use` are **truncated at 1,536 characters** in the skill listing.
- Fields include `name`, `description`, `when_to_use`, `argument-hint`, `arguments`, `disable-model-invocation`, `user-invocable`, `allowed-tools`, `disallowed-tools`, `model`, `effort`, `context: fork`, `agent`, `background`, `hooks`, `paths`, `shell`, `metadata`, `license`, `compatibility`. Names use **lowercase-with-hyphens** (except `when_to_use`); unknown fields are ignored silently.
- `user-invocable: false` hides the skill from the `/` menu (background knowledge only Claude uses). `disable-model-invocation: true` stops Claude loading it on its own **and stops it being preloaded into subagents** — never set it on a skill an agent lists in `skills:`.
- Frontmatter is read only when `---` is the file's first line.
- **Keep `SKILL.md` under 500 lines**; move detailed reference material into supporting files in the skill folder and reference them from `SKILL.md`.
- For claude.ai uploads / the Skills API, only `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools` are allowed (others are a hard error there).

## What this means for MiamiCoffeeShop
- Our 32 skills use `user-invocable: false` (they're expertise preloaded into agents, not commands).
- Skills hold **how we work** (short, stable); `knowledge/<agent>/` holds **source notes and worked examples** with links. Don't duplicate long reference text into `SKILL.md`.
