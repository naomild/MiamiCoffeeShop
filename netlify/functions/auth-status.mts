/** GET /api/auth/status → {required, signedIn, configured}. POST logs out (clears the cookie). */
import type { Config } from "@netlify/functions";
import { clearedCookie, gateEnabled, hasValidSession, isSameOrigin } from "../lib/session.ts";
import { json } from "../lib/http.ts";

export default async (req: Request): Promise<Response> => {
  if (req.method === "POST") {
    if (!isSameOrigin(req)) return json({ error: "Cross-site request refused" }, 403);
    return json({ ok: true }, 200, { "set-cookie": clearedCookie });
  }
  const required = gateEnabled(process.env);
  return json({
    required,
    signedIn: required ? hasValidSession(req.headers.get("cookie"), process.env.SESSION_SECRET) : true,
    configured: Boolean(process.env.ANTHROPIC_API_KEY),
  });
};

export const config: Config = { path: "/api/auth/status", method: ["GET", "POST"] };
