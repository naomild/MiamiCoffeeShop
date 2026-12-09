import { describe, expect, it } from "vitest";
import { randomBytes, scryptSync } from "node:crypto";
import { COOKIE, gateEnabled, hasValidSession, isSameOrigin, sessionCookie, verifyPassword } from "../netlify/lib/session.ts";

const SECRET = "s".repeat(40);
const cookieValue = (setCookie: string) => setCookie.split(";")[0];

describe("session cookie", () => {
  it("is __Host-, Secure, HttpOnly and SameSite=Strict", () => {
    const c = sessionCookie(SECRET);
    expect(c.startsWith(`${COOKIE}=`)).toBe(true);
    for (const attr of ["Secure", "HttpOnly", "SameSite=Strict", "Path=/"]) expect(c).toContain(attr);
    expect(c).not.toMatch(/Domain=/i);
  });
  it("validates a fresh cookie and rejects tampering, other secrets and expiry", () => {
    const now = Date.now();
    const v = cookieValue(sessionCookie(SECRET, now));
    expect(hasValidSession(v, SECRET, now)).toBe(true);
    expect(hasValidSession(v.replace(/.$/, (c) => (c === "A" ? "B" : "A")), SECRET, now)).toBe(false);
    expect(hasValidSession(v, "t".repeat(40), now)).toBe(false);
    expect(hasValidSession(v, SECRET, now + 9 * 3_600_000)).toBe(false);
    expect(hasValidSession(null, SECRET)).toBe(false);
    expect(hasValidSession(v, undefined)).toBe(false);
  });
});

describe("password", () => {
  it("verifies the scrypt$N$r$p$salt$hash format", async () => {
    const salt = randomBytes(16);
    const N = 1024, r = 8, p = 1; // small N keeps the test fast; production uses 2^17
    const hash = scryptSync("correct horse battery", salt, 32, { N, r, p });
    const stored = `scrypt$${N}$${r}$${p}$${salt.toString("base64")}$${hash.toString("base64")}`;
    expect(await verifyPassword("correct horse battery", stored)).toBe(true);
    expect(await verifyPassword("wrong", stored)).toBe(false);
    expect(await verifyPassword("x", "plaintext")).toBe(false);
  });
  it("turns the gate on only when a hash is set", () => {
    expect(gateEnabled({})).toBe(false);
    expect(gateEnabled({ STAFF_PASSWORD_HASH: " " })).toBe(false);
    expect(gateEnabled({ STAFF_PASSWORD_HASH: "scrypt$..." })).toBe(true);
  });
});

describe("isSameOrigin", () => {
  const req = (h: Record<string, string>) => new Request("https://shop.example/api/agents/chat", { method: "POST", headers: h });
  it("uses Fetch Metadata, then Origin", () => {
    expect(isSameOrigin(req({ "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(isSameOrigin(req({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOrigin(req({ origin: "https://shop.example" }))).toBe(true);
    expect(isSameOrigin(req({ origin: "https://evil.example" }))).toBe(false);
  });
});
