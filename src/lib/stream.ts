/** Client for POST /api/agents/chat (NDJSON stream; see netlify/functions/agents-chat.mts). */
export type StreamEvent =
  | { t: "start"; agentId: string; model: string }
  | { t: "text"; v: string }
  | { t: "done"; stop: string | null; model: string; usage: { input: number; output: number; cacheRead: number; cacheWrite: number } }
  | { t: "error"; message: string };

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function post(body: unknown, signal?: AbortSignal): Promise<Response> {
  const res = await fetch("/api/agents/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    credentials: "same-origin",
    signal,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      message = ((await res.json()) as { error?: string }).error ?? message;
    } catch {
      if (res.status === 429) message = "Too many requests. Wait a minute and try again.";
    }
    throw new ApiError(message, res.status);
  }
  return res;
}

export async function postJson<T>(body: unknown, signal?: AbortSignal): Promise<T> {
  return (await (await post(body, signal)).json()) as T;
}

/** Streams events; resolves with the full text. Throws ApiError on an error event. */
export async function streamChat(body: unknown, onText: (full: string) => void, signal?: AbortSignal): Promise<{ text: string; done?: Extract<StreamEvent, { t: "done" }> }> {
  const res = await post(body, signal);
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let text = "";
  let done: Extract<StreamEvent, { t: "done" }> | undefined;
  for (;;) {
    const { value, done: end } = await reader.read();
    if (value) buf += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      const ev = JSON.parse(line) as StreamEvent;
      if (ev.t === "text") {
        text += ev.v;
        onText(text);
      } else if (ev.t === "done") done = ev;
      else if (ev.t === "error") throw new ApiError(text ? `${ev.message}` : ev.message, 502);
    }
    if (end) break;
  }
  if (done?.stop === "refusal") text += "\n\n_The model declined to answer this one._";
  else if (done?.stop === "max_tokens") text += "\n\n_(Answer trimmed at the length limit. Ask a follow-up to continue.)_";
  return { text, done };
}
