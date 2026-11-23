import { expect, test } from "@playwright/test";

// The first development build of a route that imports the Three.js chunk can exceed the global
// 60-second timeout on a cold machine. This suite intentionally covers three such routes.
test.setTimeout(180_000);

// The site's WebGL layers (src/components/three/GLRoot.tsx). Every other spec runs with WebGL off
// (playwright.config.ts); these turn it on.
test.use({
  storageState: {
    cookies: [],
    origins: [{ origin: "http://localhost:3000", localStorage: [{ name: "mb-intro", value: "off" }] }],
  },
});

const layers = (page: import("@playwright/test").Page) =>
  page.evaluate(() => ({
    on: document.documentElement.classList.contains("gl-on"),
    backdrop: document.querySelectorAll(".gl-backdrop canvas").length,
    scenes: document.querySelectorAll(".gl-scenes canvas").length,
    backdropPointer: getComputedStyle(document.querySelector(".gl-backdrop canvas") ?? document.body).pointerEvents,
    scenesPointer: getComputedStyle(document.querySelector(".gl-scenes canvas") ?? document.body).pointerEvents,
  }));

test("both WebGL layers mount on every page, never take the pointer, and log no errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/GL Driver|WebGL/.test(m.text()) && errors.push(m.text()));
  for (const path of ["/", "/projects", "/contact"]) {
    await page.goto(path);
    await expect.poll(() => layers(page), { timeout: 30_000 }).toMatchObject({ on: true, backdrop: 1, scenes: 1 });
    const l = await layers(page);
    expect(l.backdropPointer).toBe("none");
    expect(l.scenesPointer).toBe("none");
  }
  expect(errors).toEqual([]);
});

test("links and buttons stay clickable over the scene layer", async ({ page }) => {
  await page.goto("/contact");
  await expect.poll(() => layers(page), { timeout: 30_000 }).toMatchObject({ scenes: 1 });
  const link = page.getByRole("link", { name: /projects/i }).first();
  const box = (await link.boundingBox())!;
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("a")?.textContent ?? null, [box.x + box.width / 2, box.y + box.height / 2]);
  expect(hit).not.toBeNull();
});

test('localStorage gl = "off" leaves the plain page (no canvases)', async ({ browser }) => {
  const ctx = await browser.newContext({
    storageState: {
      cookies: [],
      origins: [{ origin: "http://localhost:3000", localStorage: [{ name: "mb-intro", value: "off" }, { name: "gl", value: "off" }] }],
    },
  });
  const page = await ctx.newPage();
  await page.goto("/");
  await page.waitForTimeout(2000);
  expect(await layers(page)).toMatchObject({ on: false, backdrop: 0, scenes: 0 });
  await ctx.close();
});

test("the home page opens on the 3D laptop, its screen pinned to the display, and hands over to the page", async ({ page, browser }) => {
  void browser;
  // The intro on (mb-intro unset), WebGL on.
  await page.context().clearCookies();
  await page.addInitScript(() => localStorage.removeItem("mb-intro"));
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/mb-3d/, { timeout: 120_000 });
  // ...and the loading curtain has lifted off it.
  await page.locator(".mb-loader").waitFor({ state: "detached", timeout: 45_000 });
  // The CSS laptop steps aside; the pinned macOS screen shows once the lid is open.
  await page.evaluate(() => window.scrollTo({ top: 1.65 * innerHeight, behavior: "instant" }));
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector(".mb3-screen")!).opacity)).toBe("1");
  const screen = await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>(".mb3-screen")!;
    const tile = document.querySelector<HTMLElement>(".mb3-screen .mb-tile")!;
    const r = tile.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { transform: el.style.transform.slice(0, 9), hitInside: !!hit && el.contains(hit) };
  });
  expect(screen.transform).toBe("matrix3d(");
  expect(screen.hitInside).toBe(true);
  // Reaching the end of the scroll room hands over to the live page.
  const track = await page.evaluate(() => document.querySelector<HTMLElement>(".mb-track")!.offsetHeight);
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), track);
  await expect(page.locator("html")).toHaveClass(/mb-finished/);
  await expect(page.locator(".mb-overlay")).toBeHidden();
});
