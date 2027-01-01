import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// "@/shared" apunta a la fuente; `npm test` comprueba antes que las copias sean idénticas.
export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\/shared\//, replacement: fileURLToPath(new URL("./shared/", import.meta.url)) },
      { find: /^@a\//, replacement: fileURLToPath(new URL("./apps/paymex-a/src/", import.meta.url)) },
      { find: /^@b\//, replacement: fileURLToPath(new URL("./apps/paymex-b/src/", import.meta.url)) },
      { find: /^@c\//, replacement: fileURLToPath(new URL("./apps/paymex-c/src/", import.meta.url)) },
    ],
  },
  test: { include: ["tests/**/*.test.ts"] },
});
