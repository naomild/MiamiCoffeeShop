/**
 * Agent Console (/staff/agents/): chat with one expert, or ask the whole team through the orchestrator.
 * Agents come from /agents.json (built from .claude/agents by scripts/build-agents.ts).
 * All Claude calls go to /api/agents/chat; the API key lives only in that Netlify Function.
 */
import "./styles/app.css";
import { renderMarkdown, speakableText } from "./lib/markdown.ts";
import { ApiError, postJson, streamChat } from "./lib/stream.ts";
import { canListen, canSpeak, listen, speak, stopSpeaking } from "./lib/voice.ts";

type Agent = {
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
type Msg = { role: "user" | "assistant"; content: string };
type Plan = { summary: string; experts: { agentId: string; task: string }[]; reviewer: string };

const TEAM = "__team__";
const GROUP_ORDER = ["Lead", "Engineering", "Quality & security", "Design", "Menu & content", "Team"];
const STARTERS: Record<string, string[]> = {
  [TEAM]: [
    "We want to add a seasonal guava pastelito to the menu. What has to happen, and who does what?",
    "Plan v1 of the customer menu PWA: what do we build first, and what are the risks?",
    "A customer says the menu called a drink dairy-free but it has a 'may contain milk' note. How should we handle this?",
  ],
  orchestrator: ["What does the team look like, and who reviews what?", "Break down 'add Spanish item photos with alt text' into parallel tasks."],
  "menu-data-nutrition-steward": ["How do we record calories for a new café con leche size?", "Which changes to an item count as high-risk?"],
  "bilingual-content-editor": ["Write the English and Spanish description for a cortadito.", "Tú or usted for the menu? What are the trade-offs?"],
  "security-engineer": ["How does the staff password gate work?", "What stops an agent from editing netlify.toml?"],
  "ui-designer-apple-liquid-glass": ["How do we keep prices readable on glass over a photo?", "Propose the color tokens for dark mode."],
  "ux-designer-apple-hig": ["Walk me through the allergy filter flow.", "How should 'install the app' work on iPhone?"],
  "mobile-pwa-engineer": ["How does the menu keep working offline?", "What's our caching strategy for menu.json?"],
  "netlify-engineer": ["What does the build command check before a deploy?", "Which Netlify Free plan limits matter to us?"],
  "qa-engineer": ["What's on the release go/no-go checklist?", "How do we test contrast over glass?"],
  "software-architect": ["Explain our architecture in five lines.", "Why no database server?"],
  "agent-console-engineer": ["How does Approve turn into a commit on main?", "How do long agent jobs fit in Netlify limits?"],
  "meta-agent-builder": ["How do I add a new agent to the team?", "How are skills wired to agents?"],
};

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
};
const initials = (a: Agent) =>
  (a.displayName.includes(" ") ? a.displayName.split(" ").map((w) => w[0]).join("").slice(0, 2) : a.displayName.slice(0, 2)).toUpperCase();

let agents: Agent[] = [];
const byId = new Map<string, Agent>();
let current = TEAM;
const histories = new Map<string, Msg[]>();
let busy = false;
let controller: AbortController | null = null;

const status = $("#status");
const list = $<HTMLDivElement>("#messages");
const form = $<HTMLFormElement>("#composer");
const input = $<HTMLTextAreaElement>("#prompt");
const sendBtn = $<HTMLButtonElement>("#send");
const stopBtn = $<HTMLButtonElement>("#stop");
const micBtn = $<HTMLButtonElement>("#mic");

function announce(text: string) {
  status.textContent = text;
}

function avatar(a: Agent | "team", size = "") {
  const span = el("span", { class: `avatar ${size}`.trim(), "aria-hidden": "true" });
  if (a === "team") {
    span.classList.add("avatar--team");
    span.textContent = "★";
  } else {
    span.classList.add(`avatar--${a.color}`);
    span.textContent = initials(a);
  }
  return span;
}

function modelBadge(model: string) {
  return el("span", { class: `badge badge--${model}`, title: `Runs on Claude ${model[0].toUpperCase()}${model.slice(1)}` }, model);
}

// ---------- Sidebar ----------
function renderSidebar() {
  const nav = $("#agent-list");
  nav.replaceChildren();
  const teamBtn = el("button", { type: "button", class: "agent agent--team", "data-id": TEAM });
  teamBtn.append(avatar("team"), Object.assign(el("span", { class: "agent__text" }), {}));
  teamBtn.querySelector(".agent__text")!.append(
    el("span", { class: "agent__name" }, "Ask the whole team"),
    el("span", { class: "agent__role" }, "The orchestrator picks experts, they answer in parallel, a reviewer checks, you get one answer"),
  );
  nav.append(teamBtn);

  for (const group of GROUP_ORDER) {
    const members = agents.filter((a) => a.group === group);
    if (!members.length) continue;
    const section = el("section", { class: "agent-group", "aria-label": group });
    section.append(el("h2", { class: "agent-group__title" }, group));
    for (const a of members) {
      const b = el("button", { type: "button", class: "agent", "data-id": a.id, title: a.personality });
      const text = el("span", { class: "agent__text" });
      const nameRow = el("span", { class: "agent__name" }, a.displayName + " ");
      nameRow.append(modelBadge(a.model));
      text.append(nameRow, el("span", { class: "agent__role" }, a.role));
      b.append(avatar(a), text);
      section.append(b);
    }
    nav.append(section);
  }
  nav.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-id]");
    if (b) select(b.dataset.id!);
  });
  markSelected();
}

function markSelected() {
  document.querySelectorAll<HTMLButtonElement>("#agent-list button[data-id]").forEach((b) => {
    const on = b.dataset.id === current;
    b.classList.toggle("is-selected", on);
    if (on) b.setAttribute("aria-current", "true");
    else b.removeAttribute("aria-current");
  });
}

// ---------- Header ----------
function renderHeader() {
  const head = $("#chat-head");
  head.replaceChildren();
  if (current === TEAM) {
    const orch = byId.get("orchestrator");
    head.append(avatar("team", "avatar--lg"));
    const t = el("div", { class: "chat-head__text" });
    t.append(
      el("h1", { class: "chat-head__name" }, "The whole team"),
      el("p", { class: "chat-head__role" }, `Routed by the ${orch?.displayName ?? "Orchestrator"}: plan → experts in parallel → review gate → one combined answer.`),
    );
    head.append(t);
    return;
  }
  const a = byId.get(current)!;
  head.append(avatar(a, "avatar--lg"));
  const t = el("div", { class: "chat-head__text" });
  const h = el("h1", { class: "chat-head__name" }, a.displayName + " ");
  h.append(modelBadge(a.model));
  t.append(h, el("p", { class: "chat-head__role" }, a.role), el("p", { class: "chat-head__personality" }, `“${a.personality.replace(/^\p{Lu}\p{Ll}+:\s*/u, "")}”`));
  const details = el("details", { class: "knows" });
  details.append(el("summary", {}, `Knows: ${a.skills.length} skills · ${a.knowledge.length} knowledge files`));
  const sk = el("p", {}, "Skills: ");
  sk.append(...a.skills.map((s) => el("code", {}, s)));
  const kn = el("ul");
  for (const k of a.knowledge) {
    const li = el("li");
    li.append(el("a", { href: `https://github.com/naomild/MiamiCoffeeShop/blob/main/${k}`, target: "_blank", rel: "noopener noreferrer" }, k));
    kn.append(li);
  }
  details.append(sk, kn);
  t.append(details);
  head.append(t);
}

// ---------- Messages ----------
function bubble(role: "user" | "assistant", agent?: Agent | "team") {
  const row = el("article", { class: `msg msg--${role}` });
  if (role === "assistant" && agent) row.append(avatar(agent));
  const body = el("div", { class: "msg__body" });
  if (role === "assistant" && agent && agent !== "team") body.append(el("p", { class: "msg__who" }, agent.displayName));
  const content = el("div", { class: "msg__content prose" });
  body.append(content);
  row.append(body);
  list.append(row);
  return { row, body, content };
}

function setContent(content: HTMLElement, md: string, typing = false) {
  content.innerHTML = renderMarkdown(md);
  content.classList.toggle("is-typing", typing);
  list.scrollTop = list.scrollHeight;
}

function addSpeakButton(body: HTMLElement, getText: () => string) {
  if (!canSpeak) return;
  const b = el("button", { type: "button", class: "icon-btn speak", "aria-label": "Read this answer aloud", "aria-pressed": "false" }, "🔊 Listen");
  b.addEventListener("click", () => {
    const on = b.getAttribute("aria-pressed") === "true";
    document.querySelectorAll(".speak[aria-pressed=true]").forEach((x) => x.setAttribute("aria-pressed", "false"));
    if (on) return stopSpeaking();
    b.setAttribute("aria-pressed", "true");
    speak(speakableText(getText()), () => b.setAttribute("aria-pressed", "false"));
  });
  body.append(b);
}

function showError(where: HTMLElement, e: unknown) {
  const msg = e instanceof DOMException && e.name === "AbortError" ? "Stopped." : e instanceof Error ? e.message : String(e);
  where.append(el("p", { class: "error", role: "alert" }, msg));
  if (e instanceof ApiError && e.status === 401) void checkAuth();
}

function renderEmpty() {
  list.replaceChildren();
  const history = histories.get(current) ?? [];
  if (current !== TEAM && history.length) {
    const a = byId.get(current)!;
    for (const m of history) {
      const { content, body } = bubble(m.role, m.role === "assistant" ? a : undefined);
      setContent(content, m.content);
      if (m.role === "assistant") addSpeakButton(body, () => m.content);
    }
    return;
  }
  const empty = el("div", { class: "empty" });
  const who = current === TEAM ? "the whole team" : byId.get(current)!.displayName;
  empty.append(el("p", { class: "empty__lead" }, `Ask ${who} something. Try one of these:`));
  const chips = el("div", { class: "chips" });
  for (const s of STARTERS[current] ?? ["What are you responsible for?", "What's in your knowledge folder?"]) {
    const c = el("button", { type: "button", class: "chip" }, s);
    c.addEventListener("click", () => {
      input.value = s;
      form.requestSubmit();
    });
    chips.append(c);
  }
  empty.append(chips);
  list.append(empty);
}

function select(id: string) {
  if (busy) return;
  current = id;
  stopSpeaking();
  markSelected();
  renderHeader();
  renderEmpty();
  document.body.classList.remove("sidebar-open");
  input.placeholder = id === TEAM ? "Ask the whole team…" : `Message ${byId.get(id)!.displayName}…`;
  history.replaceState(null, "", id === TEAM ? location.pathname : `#${id}`);
  input.focus();
}

function setBusy(on: boolean) {
  busy = on;
  sendBtn.disabled = on;
  stopBtn.hidden = !on;
  document.querySelectorAll<HTMLButtonElement>("#agent-list button").forEach((b) => (b.disabled = on));
}

// ---------- One-on-one chat ----------
async function askAgent(text: string) {
  const a = byId.get(current)!;
  const history = histories.get(current) ?? [];
  if (!history.length) list.replaceChildren();
  history.push({ role: "user", content: text });
  histories.set(current, history);
  setContent(bubble("user").content, text);
  const { content, body } = bubble("assistant", a);
  setContent(content, "", true);
  announce(`${a.displayName} is answering…`);
  try {
    const { text: answer } = await streamChat(
      { mode: "chat", agentId: a.id, messages: history.slice(-40) },
      (full) => setContent(content, full, true),
      controller!.signal,
    );
    setContent(content, answer);
    history.push({ role: "assistant", content: answer });
    addSpeakButton(body, () => answer);
    announce(`${a.displayName} answered.`);
  } catch (e) {
    history.pop(); // keep user/assistant alternation for the next turn
    setContent(content, "");
    showError(body, e);
    announce("The answer failed.");
  }
}

// ---------- Whole team ----------
function step(title: string, agent?: Agent | "team") {
  const card = el("section", { class: "step" });
  const h = el("h2", { class: "step__title" });
  if (agent) h.append(avatar(agent, "avatar--sm"));
  h.append(el("span", {}, title));
  const state = el("span", { class: "step__state" }, "working…");
  h.append(state);
  card.append(h);
  return { card, state, done: (label = "done") => ((state.textContent = label), state.classList.add("is-done")) };
}

async function askTeam(question: string) {
  list.replaceChildren();
  setContent(bubble("user").content, question);
  const run = el("div", { class: "team-run" });
  list.append(run);
  const signal = controller!.signal;
  const orch = byId.get("orchestrator")!;

  // 1. Plan
  const planStep = step(`${orch.displayName} plans who should answer`, orch);
  run.append(planStep.card);
  announce("The orchestrator is planning…");
  let plan: Plan;
  try {
    plan = (await postJson<{ plan: Plan }>({ mode: "plan", question }, signal)).plan;
  } catch (e) {
    planStep.done("failed");
    return showError(planStep.card, e);
  }
  planStep.done();
  planStep.card.append(el("p", { class: "step__summary" }, plan.summary || "Here's the team for this question."));
  const picks = el("ul", { class: "picks" });
  for (const p of plan.experts) {
    const a = byId.get(p.agentId)!;
    const li = el("li");
    li.append(avatar(a, "avatar--sm"), el("strong", {}, a.displayName), el("span", {}, ` ${p.task}`));
    picks.append(li);
  }
  planStep.card.append(picks);

  // 2. Experts in parallel
  const grid = el("div", { class: "expert-grid" });
  run.append(grid);
  announce(`${plan.experts.length} experts are answering in parallel…`);
  const results = await Promise.all(
    plan.experts.map(async (p) => {
      const a = byId.get(p.agentId)!;
      const s = step(a.displayName, a);
      s.card.classList.add("step--expert");
      const content = el("div", { class: "prose is-typing" });
      s.card.append(content);
      grid.append(s.card);
      try {
        const { text } = await streamChat({ mode: "expert", agentId: a.id, question, task: p.task }, (full) => setContent(content, full, true), signal);
        setContent(content, text);
        s.done();
        return { agentId: a.id, text };
      } catch (e) {
        content.classList.remove("is-typing");
        s.done("failed");
        showError(s.card, e);
        return null;
      }
    }),
  );
  const answers = results.filter((r): r is { agentId: string; text: string } => Boolean(r?.text.trim()));
  if (!answers.length) return announce("No expert could answer.");

  // 3. Review gate
  const reviewer = byId.get(plan.reviewer) ?? byId.get("qa-engineer")!;
  const rs = step(`${reviewer.displayName} reviews the answers`, reviewer);
  const rContent = el("div", { class: "prose is-typing" });
  rs.card.append(rContent);
  run.append(rs.card);
  announce(`${reviewer.displayName} is reviewing…`);
  let review: { agentId: string; text: string } | undefined;
  try {
    const { text } = await streamChat({ mode: "review", agentId: reviewer.id, question, answers }, (full) => setContent(rContent, full, true), signal);
    setContent(rContent, text);
    rs.done();
    review = { agentId: reviewer.id, text };
  } catch (e) {
    rContent.classList.remove("is-typing");
    rs.done("skipped");
    showError(rs.card, e);
  }

  // 4. Synthesis
  const fs = step(`${orch.displayName}: the team's answer`, "team");
  fs.card.classList.add("step--final");
  const fContent = el("div", { class: "prose is-typing" });
  fs.card.append(fContent);
  run.append(fs.card);
  announce("The orchestrator is writing the team's answer…");
  try {
    const { text } = await streamChat({ mode: "synthesize", question, answers, review }, (full) => setContent(fContent, full, true), signal);
    setContent(fContent, text);
    fs.done();
    addSpeakButton(fs.card, () => text);
    announce("The team's answer is ready.");
    fs.card.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  } catch (e) {
    fContent.classList.remove("is-typing");
    fs.done("failed");
    showError(fs.card, e);
  }
}

// ---------- Composer ----------
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text || busy) return;
  input.value = "";
  stopSpeaking();
  controller = new AbortController();
  setBusy(true);
  try {
    if (current === TEAM) await askTeam(text);
    else await askAgent(text);
  } finally {
    setBusy(false);
    controller = null;
    input.focus();
  }
});
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    form.requestSubmit();
  }
});
stopBtn.addEventListener("click", () => controller?.abort());

if (canListen) {
  micBtn.hidden = false;
  let stop: (() => void) | null = null;
  micBtn.addEventListener("click", () => {
    if (stop) return stop();
    micBtn.setAttribute("aria-pressed", "true");
    announce("Listening…");
    stop = listen(
      document.documentElement.lang === "es" ? "es-US" : "en-US",
      (t) => (input.value = t),
      (err) => {
        stop = null;
        micBtn.setAttribute("aria-pressed", "false");
        announce(err ?? "Stopped listening.");
        input.focus();
      },
    );
  });
}

$("#menu-toggle").addEventListener("click", () => document.body.classList.toggle("sidebar-open"));

// ---------- Auth ----------
async function checkAuth() {
  const dialog = $<HTMLDialogElement>("#login");
  const banner = $("#banner");
  try {
    const s = (await (await fetch("/api/auth/status", { credentials: "same-origin" })).json()) as { required: boolean; signedIn: boolean; configured: boolean };
    $("#signout").hidden = !s.required || !s.signedIn;
    banner.hidden = s.configured;
    if (s.required && !s.signedIn && !dialog.open) dialog.showModal();
  } catch {
    banner.hidden = false;
    banner.textContent = "Can't reach the Agent Console functions. Run it with `netlify dev` locally, or deploy to Netlify.";
  }
}

$<HTMLFormElement>("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const pw = $<HTMLInputElement>("#password");
  const err = $("#login-error");
  err.textContent = "";
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: pw.value }),
    credentials: "same-origin",
  });
  if (res.ok) {
    pw.value = "";
    $<HTMLDialogElement>("#login").close();
    await checkAuth();
    input.focus();
  } else {
    err.textContent = res.status === 429 ? "Too many tries. Wait a minute." : ((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Sign-in failed.";
    pw.select();
  }
});
$<HTMLDialogElement>("#login").addEventListener("cancel", (e) => e.preventDefault());
$("#signout").addEventListener("click", async () => {
  await fetch("/api/auth/status", { method: "POST", credentials: "same-origin" });
  histories.clear();
  location.reload();
});

// ---------- Boot ----------
(async () => {
  void checkAuth();
  try {
    agents = ((await (await fetch("/agents.json")).json()) as { agents: Agent[] }).agents;
  } catch {
    $("#agent-list").textContent = "Couldn't load the team list.";
    return;
  }
  for (const a of agents) byId.set(a.id, a);
  renderSidebar();
  const fromHash = () => {
    const hash = decodeURIComponent(location.hash.slice(1));
    return byId.has(hash) ? hash : TEAM;
  };
  select(fromHash());
  addEventListener("hashchange", () => fromHash() !== current && select(fromHash()));
})();
