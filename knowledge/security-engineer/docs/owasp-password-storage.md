# OWASP: password storage (the staff password)

**Source** (fetched 2026-12-09): https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html

## Key facts
- Never store passwords in plain text. Fast hashes (SHA-256) are **not** suitable. Use a slow, salted algorithm.
- Order of preference:
  1. **Argon2id**: minimum m=19 MiB, t=2, p=1 (or one of the other listed equal-strength settings).
  2. **scrypt**, if Argon2id isn't available: N=2^17 (128 MiB), r=8, p=1. Alternatives: N=2^16 r=8 p=2, N=2^15 r=8 p=3, N=2^14 r=8 p=5, N=2^13 r=8 p=10.
  3. **bcrypt** for legacy systems only: work factor ≥ 10, input ≤ 72 bytes.
  4. **PBKDF2-HMAC-SHA256** with ≥ 600,000 iterations if FIPS-140 is required.
- Use a unique salt per password. A **pepper** (a secret kept outside the database) adds defense in depth.
- Hashing should take **under one second**. Too slow a hash lets a flood of logins exhaust the CPU (DoS).
- Store the algorithm and its parameters with the hash (for example in PHC string format), so you can upgrade later.
- Accept the full Unicode range, and don't reduce the entropy of the input before hashing.

## What this means for MiamiCoffeeShop
- Node's built-in `crypto.scrypt` gives OWASP's scrypt option **with no dependency**. Store `STAFF_PASSWORD_HASH` as `scrypt$N$r$p$salt$hash` (base64) in a Netlify env var. Compare with `timingSafeEqual`.
- N=2^17, r=8 needs about 128 MiB per hash, so pass `maxmem` (Node's default `maxmem` is 32 MiB). Measure in the Function. If it's too slow or memory-heavy, use OWASP's equal-strength row N=2^15, r=8, p=3 instead.
- The login endpoint has one of our two Netlify rate-limit rules, so brute force is throttled.
- Example: `examples/02-password-hash-scrypt.ts`.
