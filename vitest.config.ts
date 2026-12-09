import { defineConfig } from "vitest/config";

// knowledge/ has its own runner (cd knowledge && npm run examples), including Playwright specs.
export default defineConfig({ test: { include: ["tests/**/*.test.ts"] } });
