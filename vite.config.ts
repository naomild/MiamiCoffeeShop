import { defineConfig } from "vite";
import { resolve } from "node:path";

const root = import.meta.dirname;

// Multi-page static site: home, the staff Agent Console, Resources and the build guide.
export default defineConfig({
  build: {
    outDir: "dist",
    rollupOptions: {
      input: {
        home: resolve(root, "index.html"),
        console: resolve(root, "staff/agents/index.html"),
        resources: resolve(root, "resources/index.html"),
        guide: resolve(root, "guide/index.html"),
      },
    },
  },
});
