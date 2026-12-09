# Miami Coffee Shop Menu

An installable, offline-capable, English/Spanish menu for our Miami coffee shop, designed and built by a team of **12 Claude agents**. This repo holds the research docs, the agent team (`.claude/agents`, `.claude/skills`, `knowledge/`) and **Agent Console v1**: a web app where staff talk to the experts.

**Live site:** _add your Netlify URL here after deploying_ · **Source:** https://github.com/naomild/MiamiCoffeeShop

## What the web app does

- **Sidebar of the whole team**: all 12 agents grouped by area, each with a first name (Marisol, Ignacio, Sable, Lucía…), role, model badge (opus / sonnet / haiku) and personality. See [docs/agent-brains.md](docs/agent-brains.md).
- **One-on-one chat** with any agent, streamed as it's written. Each agent knows its own agent file, its preloaded skills and its `knowledge/<agent>/` folder.
- **Ask the whole team**: the orchestrator picks 2–4 experts, they answer **in parallel** (you watch each one work), a review gate (software architect, security engineer or QA engineer) stress-tests the answers, and the orchestrator writes one answer with **Answer, Risks, Next steps (with owners) and Open questions**.
- **Voice**: "Listen" reads any answer aloud; the 🎤 button dictates a question where the browser supports speech recognition.
- **Resources** (`/resources/`) and **How it was built** (`/guide/`) pages, linked from every page.
- **The Claude API key never reaches the browser.** Every Claude call runs in a Netlify Function that reads `ANTHROPIC_API_KEY` from Netlify's environment variables.

```
Build (netlify.toml → npm run build)
  scripts/build-agents.ts    .claude/agents/*.md                     → public/agents.json (names, roles, models; no prompts)
  scripts/build-prompts.ts   agents + skills + knowledge/ + CLAUDE.md
                             + docs/decisions.md                      → netlify/lib/prompts.generated.json (server only)
  vite build                 /, /staff/agents/, /resources/, /guide/  → dist/

Browser /staff/agents/ ── POST /api/agents/chat ──► netlify/functions/agents-chat.mts ──► Claude API
                       ◄── streamed answer ───────  (key from env var, rate-limited)
```

## Deploy to Netlify (step by step)

You need a GitHub account with access to this repo, a free Netlify account, and a Claude API key from the [Claude Console](https://platform.claude.com/) (Settings → API keys).

1. **Import the repo.** In Netlify, choose **Add new project** (older screens say *Add new site*) **→ Import an existing project → GitHub**, authorize Netlify, and pick `naomild/MiamiCoffeeShop`.
2. **Keep the build settings as they are.** `netlify.toml` already sets the build command (`npm run build`), the publish folder (`dist`), the functions folder (`netlify/functions`) and Node 22. Leave the fields Netlify pre-fills.
3. **Add the API key.** Before (or right after) the first deploy, go to **Project configuration → Environment variables → Add a variable**:
   - Key: `ANTHROPIC_API_KEY`
   - Value: your Claude API key
   - Tick **Contains secret values** if your plan shows it.

   Never put the key in the code, in a file in the repo, or in a variable starting with `VITE_`.
4. **Deploy.** Click **Deploy**. If you added the key after the first deploy, go to **Deploys → Trigger deploy** and deploy again: variables only take effect on the next build. The build takes about a minute.
5. **Try it.** Open `https://<your-site>.netlify.app/staff/agents/`, pick an agent and ask a question, then try **Ask the whole team**. If you see "The Claude API key isn't set yet", the variable is missing: add it and redeploy.
6. **Optional: rename the site** under **Project configuration → General** (project details), for example `miami-coffee-team.netlify.app`.

### Optional: staff password

Without a password the Console is open to anyone with the link (fine for a demo; it's still rate-limited to 30 requests per minute per IP and answers are length-capped). To require a staff password:

1. On your computer, in this repo: `npm install`, then `npm run hash-password -- 'a long passphrase of 12+ characters'`. It prints a line starting with `scrypt$`.
2. In Netlify, add two variables (both secret):
   - `STAFF_PASSWORD_HASH` = the printed `scrypt$…` line
   - `SESSION_SECRET` = a random string of 32+ characters (for example the output of `openssl rand -base64 48`)
3. Redeploy. `/staff/agents/` now asks for the password, and a session lasts 8 hours.

If someone else (a grader, a teammate) needs to try it, either leave the password off or share the passphrase with them privately.

## What to submit

- Your Netlify link, for example `https://<your-site>.netlify.app/` (the Console is at `/staff/agents/`)
- The GitHub repository: https://github.com/naomild/MiamiCoffeeShop

## Run it locally

```bash
npm install
npm test                          # unit + Function tests (Claude mocked)
npm run build                     # builds agents.json, the server-side prompts and the site into dist/
npx playwright test --trace off   # UI and accessibility tests against the built site (API mocked)
```

To chat for real on your machine, use the Netlify CLI so the Functions run too:

```bash
export ANTHROPIC_API_KEY=...      # in your own terminal only
npx netlify dev                   # http://localhost:8888/staff/agents/
```

## Cost and limits

- Agents run on **Claude Opus 5.5** (`opus`: orchestrator, architect, security, Agent Console engineer), **Claude Sonnet 5.5** (`sonnet`: most of the team) or **Claude Haiku 5.5** (`haiku`: the bilingual editor), as set in each agent's frontmatter ([docs/agent-brains.md](docs/agent-brains.md)). The server maps the name to the model; the browser can't choose.
- Each agent's system prompt (agent file + skills + knowledge, about 50–85k characters) is sent with **prompt caching**, so follow-up questions within a few minutes read it from the cache at a fraction of the price.
- An "Ask the whole team" run makes about 5–7 calls (plan, 2–4 experts, review, synthesis). Each call is capped (`max_tokens` 1,500–4,000) and stopped at 50 seconds to stay within Netlify's 60-second Function limit.
- Rate limits (Netlify, per IP): 30 chat calls and 10 login attempts per minute. These are the two rules the Netlify Free plan allows.

## Where things are

| Path | What |
|---|---|
| `docs/` | Source of truth: research, architecture, security, testing. Start with `docs/decisions.md`. |
| `.claude/agents/`, `.claude/skills/` | The 12 agents and 32 skills (also used by Claude Code: `claude --agent orchestrator`). |
| `knowledge/<agent>/` | Each agent's reference notes (with source links) and worked examples. |
| `index.html`, `staff/agents/`, `resources/`, `guide/` | The site's pages. |
| `src/` | Front-end TypeScript and CSS. |
| `netlify/functions/` | `agents-chat` (Claude), `auth-login`, `auth-status`. |
| `netlify/lib/` | Server-only helpers: models, session, request validation. |
| `scripts/` | Build steps and the password-hash helper. |
| `tests/` | Vitest tests; `tests/e2e/` Playwright + axe tests. |

AI agents can be wrong. Answers are general information, not allergy, medical, legal or tax advice. For allergy questions see the [FDA's Food Allergies page](https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies).
