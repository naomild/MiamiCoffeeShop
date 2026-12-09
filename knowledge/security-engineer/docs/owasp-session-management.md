# OWASP: session management (staff session cookie)

**Source** (fetched 2026-12-09): https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html

## Key facts
- **`Secure`** is mandatory, so the session ID is never sent over plain HTTP. Forcing HTTPS on the site does **not** protect a cookie that lacks `Secure`.
- **`HttpOnly`** keeps the session cookie away from page scripts (XSS).
- **`SameSite`**: `Strict` excludes cross-site requests. `Lax` allows top-level cross-site navigations with safe methods. OWASP treats SameSite as **defense in depth** against CSRF, not the main defense.
- **Cookie prefixes**: `__Host-` requires `Secure`, **no `Domain`**, and `Path=/`. It's recommended for session IDs. Example:
  `Set-Cookie: __Host-SessionID=<value>; Secure; HttpOnly; SameSite=Strict; Path=/`
- **Idle timeout**: every session needs one, and the **server** must enforce it. Client-side timers can be bypassed. Add an absolute timeout as well.

## What this means for MiamiCoffeeShop
- After a correct staff password, `auth-login` sets `__Host-mcs_session=<id>.<hmac>; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`.
- The session record in Blobs (`sessions/s/<id>`) holds `createdAt` and `lastSeenAt`:
  - idle timeout: 30 min
  - absolute timeout: 8 h
  - every request checks both on the server
  - logout deletes the record
- Use a new random session ID at every login (prevents session fixation).
- Example: `examples/01-signed-session-cookie.ts`.
