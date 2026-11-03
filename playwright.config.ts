import { defineConfig, devices } from "@playwright/test";

// End-to-end checks of interactive sections in a real browser. Reuses a running dev server
// on :3000 (or starts one), Chromium only.
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
    // The home page's MacBook intro holds the page still and covers it for the first stretch of
    // scroll; every spec tests the page itself, so it starts with the intro off. e2e/intro.spec.ts
    // turns it back on to test the intro. WebGL is off too (the headless browser draws it in
    // software, slowly); e2e/webgl.spec.ts turns it on to test the 3D layers.
    storageState: "e2e/fixtures/no-intro.json",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
