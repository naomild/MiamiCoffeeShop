/**
 * Example 2: hash and verify the staff password with scrypt (OWASP Password Storage).
 *
 * What good looks like:
 *  - OWASP parameters N=2^17, r=8, p=1 (128 MiB) with a 16-byte random salt
 *  - parameters stored WITH the hash so they can be upgraded later
 *  - maxmem raised above Node's 32 MiB default, or scrypt throws
 *  - constant-time comparison; malformed stored hashes fail closed
 * Generate the env value once, locally:  node 02-password-hash-scrypt.ts --hash 'the password'
 * (paste the output into Netlify as STAFF_PASSWORD_HASH; never commit it)
 *
 * Run self-check: node knowledge/security-engineer/examples/02-password-hash-scrypt.ts
 */
import assert from "node:assert/strict";
import { randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";

const scrypt = (pw: string | Buffer, salt: Buffer, len: number, o: ScryptOptions) =>
  new Promise<Buffer>((res, rej) => scryptCb(pw, salt, len, o, (e, k) => (e ? rej(e) : res(k))));

const DEFAULT = { N: 2 ** 17, r: 8, p: 1 };
const maxmemFor = (N: number, r: number) => 128 * N * r + 1024 * 1024; // documented memory need + headroom

export async function hashPassword(pw: string, { N, r, p } = DEFAULT) {
  const salt = randomBytes(16);
  const key = await scrypt(pw.normalize("NFC"), salt, 32, { N, r, p, maxmem: maxmemFor(N, r) });
  return `scrypt$${N}$${r}$${p}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [N, r, p] = parts.slice(1, 4).map(Number);
  if (![N, r, p].every(Number.isInteger)) return false;
  const salt = Buffer.from(parts[4], "base64"), expected = Buffer.from(parts[5], "base64");
  const key = await scrypt(pw.normalize("NFC"), salt, expected.length, { N, r, p, maxmem: maxmemFor(N, r) });
  return timingSafeEqual(key, expected);
}

if (process.argv[2] === "--hash" && process.argv[3]) {
  console.log(await hashPassword(process.argv[3]));
} else {
  const t0 = performance.now();
  const stored = await hashPassword("café con leche 🌴");
  const ms = Math.round(performance.now() - t0);
  assert.match(stored, /^scrypt\$131072\$8\$1\$/);
  assert.equal(await verifyPassword("café con leche 🌴", stored), true);
  assert.equal(await verifyPassword("cafe con leche 🌴", stored), false);
  assert.equal(await verifyPassword("anything", "plaintext-password"), false, "malformed hash fails closed");
  assert.notEqual(await hashPassword("x"), await hashPassword("x"), "unique salt per hash");
  assert.ok(ms < 1000, `OWASP: hashing should take under a second (took ${ms} ms)`);
  console.log(`02-password-hash-scrypt: OK (one hash took ${ms} ms)`);
}
