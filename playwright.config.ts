import { defineConfig, devices } from "@playwright/test";

// End-to-end checks in a real browser, Chromium only.
//   npm run test:e2e              reuses a dev server on :3000 (or starts one)
//   E2E_PROD=1 npm run test:e2e   serves the production build (`NEXT_DIST_DIR=.next-prod next build`
//                                 first) on :3002 (or E2E_PORT): no cold compiles, no dev overlay, the real site
const prod = Boolean(process.env.E2E_PROD);
const port = prod ? Number(process.env.E2E_PORT ?? 3002) : 3000;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  // CI (.github/workflows/ci.yml) retries once, so one slow runner doesn't fail a push, and keeps a report
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
    // the one-time note about recruiter mode has been seen, so it never lands on top of a test
    storageState: { cookies: [], origins: [{ origin: `http://localhost:${port}`, localStorage: [{ name: "mode-hint", value: "1" }] }] },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: prod ? `npx next start -p ${port}` : "npm run dev",
    url: `http://localhost:${port}`,
    reuseExistingServer: !prod,
    timeout: 180_000,
    env: prod ? { NEXT_DIST_DIR: ".next-prod" } : {},
  },
});
