import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

// Screenshot comparisons of the key pages, at rest: reduced motion, no splash, the live bits (the
// reader count, the chat launcher, the page folio) left out. Baselines are per platform, since fonts
// render differently on Windows and Linux: make the Linux ones with the "Visual baselines" workflow,
// local ones with `npx playwright test e2e/visual.spec.ts --update-snapshots`. Without baselines for
// this platform the comparisons are skipped, not failed.

const DIR = join(__dirname, "visual.spec.ts-snapshots");
const haveBaselines = existsSync(DIR) && readdirSync(DIR).some((f) => f.endsWith(`-${process.platform}.png`));

const HIDE = "[data-chat], .page-folio { visibility: hidden !important; }";

test.beforeEach(async ({ page }, info) => {
  const updating = info.config.updateSnapshots === "all" || info.config.updateSnapshots === "changed";
  test.skip(!haveBaselines && !updating, `No screenshot baselines for ${process.platform} yet`);
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await page.addInitScript(() => {
    try {
      sessionStorage.setItem("eh-splash", "1");
      localStorage.setItem("theme", "light");
      localStorage.setItem("theme-cord-used", "1");
    } catch {
      /* storage blocked */
    }
  });
  // the reader count changes every day: answer as if analytics were off, so the meter hides
  await page.route("**/api/stats", (r) => r.fulfill({ json: { available: false } }));
});

async function settle(page: import("@playwright/test").Page, path: string) {
  await page.goto(path, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: HIDE });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
}

const PAGES: [string, string][] = [
  ["home", "/"],
  ["case-study", "/projects/iac-migration"],
  ["savings", "/aws-savings"],
  ["incidents", "/incidents"],
  ["contact", "/contact"],
  ["privacy", "/privacy"],
];

test.describe("desktop", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  for (const [name, path] of PAGES) {
    test(`${name} looks the same`, async ({ page }) => {
      await settle(page, path);
      await expect(page).toHaveScreenshot(`${name}-desktop.png`, { animations: "disabled", maxDiffPixelRatio: 0.01 });
    });
  }
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  for (const [name, path] of PAGES.filter(([n]) => ["home", "savings", "contact"].includes(n))) {
    test(`${name} looks the same on a phone`, async ({ page }) => {
      await settle(page, path);
      await expect(page).toHaveScreenshot(`${name}-phone.png`, { animations: "disabled", maxDiffPixelRatio: 0.01 });
    });
  }
});

test("home looks the same in dark mode", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await settle(page, "/");
  await expect(page).toHaveScreenshot("home-dark.png", { animations: "disabled", maxDiffPixelRatio: 0.01 });
});
