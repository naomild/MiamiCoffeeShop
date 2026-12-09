/**
 * Make the STAFF_PASSWORD_HASH value for Netlify (scrypt, N=2^17, r=8, p=1).
 * Run: npm run hash-password -- 'your long passphrase'
 * Paste the printed line into Netlify as STAFF_PASSWORD_HASH. Never commit it next to the password.
 */
import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;
const pw = process.argv[2];
if (!pw || pw.length < 12) {
  console.error("Usage: npm run hash-password -- '<passphrase of 12+ characters>'");
  process.exit(1);
}
const N = 2 ** 17, r = 8, p = 1;
const salt = randomBytes(16);
const hash = await scrypt(pw, salt, 32, { N, r, p, maxmem: 256 * N * r + 1024 * 1024 });
console.log(`scrypt$${N}$${r}$${p}$${salt.toString("base64")}$${hash.toString("base64")}`);
