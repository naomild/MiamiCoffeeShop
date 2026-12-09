/** POST /api/auth/login {password}: staff password gate (docs/04 §4.3). Free-plan rateLimit rule #1. */
import type { Config } from "@netlify/functions";
import { gateEnabled, isSameOrigin, sessionCookie, verifyPassword } from "../lib/session.ts";
import { json } from "../lib/http.ts";

export default async (req: Request): Promise<Response> => {
  if (req.method !== "POST") return json({ error: "Use POST" }, 405, { allow: "POST" });
  if (!isSameOrigin(req)) return json({ error: "Cross-site request refused" }, 403);
  const hash = process.env.STAFF_PASSWORD_HASH;
  const secret = process.env.SESSION_SECRET;
  if (!gateEnabled(process.env)) return json({ ok: true, required: false });
  if (!secret || secret.length < 32) return json({ error: "SESSION_SECRET (32+ characters) is not set in Netlify." }, 503);

  let password = "";
  try {
    password = String(((await req.json()) as { password?: unknown }).password ?? "");
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  if (!password || password.length > 200 || !(await verifyPassword(password, hash!))) {
    return json({ error: "Wrong password" }, 401); // same message for every failure
  }
  return json({ ok: true, required: true }, 200, { "set-cookie": sessionCookie(secret) });
};

export const config: Config = {
  path: "/api/auth/login",
  method: "POST",
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
