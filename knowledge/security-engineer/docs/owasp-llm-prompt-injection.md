# OWASP: LLM prompt injection prevention (Agent Console)

**Source** (fetched 2026-12-09): https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html

## Key facts
- **Input filters are not a security boundary.** LLMs don't enforce a boundary between instructions and data, and an attacker can rephrase in endless ways. Filtering on keywords like "delete" or "system" causes false positives. Use filters for logging and rate limiting only.
- **Structured prompts** (separating system instructions from user data) help with formatting, but the docs stress that they "do not establish prompt-injection resistance or authorize actions". **Enforce permissions at the tool boundary.**
- **Human-in-the-loop**: require human approval for consequential tool actions. Base the decision on the **proposed operation, target, arguments and caller's authority**. "The execution component must verify approval for the **exact** action."
- **Least privilege**: give the LLM app minimal permissions and restrict API scopes.
- **Monitoring**: rate-limit per user/IP. Log security metadata and decisions, but **not** credentials, secrets or unnecessary prompt/response content.
- Best-of-N attacks: given enough attempts, the tested models were jailbroken (89% on GPT-4o, 78% on Claude 3.5 Sonnet in the 2024 study). Rate limiting restricts attempts but doesn't make a model robust.
- Guardrail models (Llama Guard and similar) sit **alongside** deterministic controls, never in place of them.

## What this means for MiamiCoffeeShop (already our design; keep it this way)
- Agents can only **propose**. The Approve endpoint commits exactly the **stored** diff that staff reviewed, after it:
  - checks the proposal hash
  - re-runs the path allow-list and the deny-list
  - validates the menu schema
  - checks the session and CSRF
- Text from `menu.json`, file contents and chat is **data**. Tools never take free-form shell or URL input.
- The PAT can write only Contents on one repo. Even a fully hijacked agent can't change `netlify/`, `.github/` or `.claude/`, because the server rejects those paths before any GitHub call.
- Example: `examples/03-path-allowlist.ts`.
