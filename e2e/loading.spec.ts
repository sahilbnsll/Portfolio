import { expect, test } from "@playwright/test";

// Phase 2 loading strategy: what is on the critical path, and what waits.

test("hero map paints a static picture first, then the live map takes over", async ({ page }) => {
  await page.goto("/");
  const still = page.locator("[data-ready]").first();
  await expect(still).toHaveAttribute("data-ready", "false");
  const image = await still.evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(image).toMatch(/map-(light|dark)\.webp/);
  // Live map mounts once the page is idle; the picture fades out once it has rendered.
  await expect(page.locator("canvas.maplibregl-canvas")).toHaveCount(1, { timeout: 30_000 });
  await expect(still).toHaveAttribute("data-ready", "true", { timeout: 30_000 });
});

test("the map credits its data (OpenStreetMap licence), compact until opened", async ({ page }) => {
  await page.goto("/");
  const credit = page.locator("details").filter({ has: page.locator("summary", { hasText: "Map data credits" }) });
  const osm = credit.getByRole("link", { name: "OpenStreetMap" });
  await expect(osm).toBeHidden();
  await credit.locator("summary").click();
  await expect(osm).toBeVisible();
  await expect(osm).toHaveAttribute("href", "https://www.openstreetmap.org/copyright");
  await expect(credit.getByRole("link", { name: "OpenFreeMap" })).toBeVisible();
});

test("the static map matches the theme", async ({ browser }) => {
  // The theme is chosen before the page loads (as a returning visitor's saved choice), not
  // flipped by hand afterwards: a hand-set class can be reset by hydration finishing late.
  for (const theme of ["dark", "light"] as const) {
    const context = await browser.newContext();
    await context.addInitScript((t) => localStorage.setItem("theme", t), theme);
    const page = await context.newPage();
    await page.goto("/");
    const still = page.locator("[data-ready]").first();
    await expect(page.locator("html")).toHaveClass(new RegExp(theme));
    await expect.poll(() => still.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain(`map-${theme}.webp`);
    await context.close();
  }
});

test("the terminal window and its shell are not loaded until it is opened", async ({ page }) => {
  const scripts: string[] = [];
  page.on("response", (r) => r.request().resourceType() === "script" && scripts.push(r.url()));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.mouse.wheel(0, 6000); // even with the whole page scrolled through
  await page.waitForTimeout(1500);
  await expect(page.locator("#terminal-window")).toHaveCount(0);
  const before = scripts.length;
  await page.locator("#terminal-toggle").click();
  await expect(page.locator("#terminal-window")).toBeVisible({ timeout: 30_000 });
  expect(scripts.length).toBeGreaterThan(before); // its code arrived on demand
});

for (const path of ["/", "/projects", "/blog", "/contact", "/resume"]) {
  test(`no console errors on ${path} (LazyMotion strict, lazy chunks)`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" && !/sprite|Failed to load resource|webgl|WebGL/i.test(msg.text())) errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await page.mouse.wheel(0, 4000);
    await page.waitForTimeout(1500);
    expect(errors).toEqual([]);
  });
}
