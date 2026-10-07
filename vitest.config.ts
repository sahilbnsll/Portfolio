import { defineConfig } from "vitest/config";

// Unit tests for pure logic live next to the code as *.test.ts. Browser tests are Playwright
// specs in e2e/ and must not be picked up here.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
