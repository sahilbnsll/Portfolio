import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests for pure logic live next to the code as *.test.ts. Browser tests are Playwright
// specs in e2e/ and must not be picked up here. `@/` mirrors the tsconfig path alias.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  // components use the automatic JSX runtime, as Next compiles them
  esbuild: { jsx: "automatic" },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
