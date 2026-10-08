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

test("the static map matches the theme", async ({ page }) => {
  await page.goto("/");
  const still = page.locator("[data-ready]").first();
  for (const theme of ["dark", "light"] as const) {
    await page.evaluate((t) => {
      document.documentElement.classList.remove("light", "dark");
      document.documentElement.classList.add(t);
    }, theme);
    expect(await still.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain(`map-${theme}.webp`);
  }
});

test("the terminal is not loaded until its section approaches", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const terminal = page.locator("#terminal");
  await expect(terminal.getByText("Sahil Terminal")).toHaveCount(0);
  await terminal.scrollIntoViewIfNeeded();
  await expect(terminal.getByText(/type .help./i)).toBeVisible({ timeout: 20_000 });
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
