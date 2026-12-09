/** Home, Resources and Guide pages: shared styles, plus the team grid on the home page. */
import "./styles/app.css";

type Agent = { id: string; displayName: string; role: string; model: string; color: string; personality: string };

const grid = document.querySelector<HTMLUListElement>("#team-grid");
if (grid) {
  fetch("/agents.json")
    .then((r) => r.json() as Promise<{ agents: Agent[] }>)
    .then(({ agents }) => {
      for (const a of agents) {
        const li = document.createElement("li");
        const av = document.createElement("span");
        av.className = `avatar avatar--${a.color}`;
        av.setAttribute("aria-hidden", "true");
        av.textContent = a.displayName.includes(" ") ? a.displayName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() : a.displayName.slice(0, 2).toUpperCase();
        const text = document.createElement("span");
        const link = document.createElement("a");
        link.href = `/staff/agents/#${a.id}`;
        link.textContent = a.displayName;
        const badge = document.createElement("span");
        badge.className = `badge badge--${a.model}`;
        badge.textContent = a.model;
        const role = document.createElement("span");
        role.className = "agent__role";
        role.textContent = a.role;
        text.className = "agent__text";
        const name = document.createElement("span");
        name.className = "agent__name";
        name.append(link, " ", badge);
        text.append(name, role);
        text.title = a.personality;
        li.append(av, text);
        grid.append(li);
      }
    })
    .catch(() => (grid.textContent = "Couldn't load the team list."));
}
