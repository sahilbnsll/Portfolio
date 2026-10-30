import { expect, test, type Page } from "@playwright/test";

// The home page's MacBook intro (src/components/intro, src/lib/intro.ts): a scroll-driven scene
// over the live page. Every other spec runs with it off (playwright.config.ts); these turn it on.
test.use({ storageState: { cookies: [], origins: [] } });

const state = (page: Page) =>
  page.evaluate(() => {
    const overlay = document.querySelector<HTMLElement>(".mb-overlay");
    const page = document.querySelector<HTMLElement>(".mb-page")!;
    return {
      overlay: overlay ? getComputedStyle(overlay).display : "absent",
      overlayVisible: overlay ? getComputedStyle(overlay).visibility : "absent",
      track: document.querySelector<HTMLElement>(".mb-track")?.offsetHeight ?? 0,
      position: getComputedStyle(page).position,
      transform: getComputedStyle(page).transform,
      pageTop: Math.round(page.getBoundingClientRect().top),
      innerHeight,
    };
  });

test.describe("desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("starts as a shut laptop over a held, hidden page and ends on the page itself", async ({ page }) => {
    await page.goto("/");
    const start = await state(page);
    expect(start.overlay).toBe("block");
    expect(start.position).toBe("sticky");
    expect(start.track).toBe(Math.round(start.innerHeight * 3.2));
    expect(start.transform).not.toBe("none"); // scaled into the Safari window
    await expect(page.locator(".mb-title")).toContainText("Sahil Bansal");

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), start.track);
    await expect.poll(async () => (await state(page)).transform).toBe("none");
    const end = await state(page);
    expect(end.overlayVisible).toBe("hidden");
    expect(end.pageTop).toBe(0); // the page sits exactly where it would without the intro
  });

  test("Skip intro goes straight to the top of the page", async ({ page }) => {
    await page.goto("/");
    const { track } = await state(page);
    await page.getByRole("button", { name: "Skip intro" }).click();
    await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBe(track);
  });

  test("a link to a home section lands on the section, past the intro", async ({ page }) => {
    await page.goto("/#architecture");
    await expect
      .poll(() => page.evaluate(() => Math.round(document.getElementById("architecture")!.getBoundingClientRect().top)), { timeout: 15_000 })
      .toBeLessThan(200);
    const { track } = await state(page);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(track);
  });

  test("Safari's start page links to the real profiles and projects", async ({ page }) => {
    await page.goto("/");
    // Safari is open on its start page here (see the timeline in macbook-intro.css).
    await page.evaluate(() => window.scrollTo({ top: 1.65 * innerHeight, behavior: "instant" }));
    await page.waitForTimeout(400);
    const lumacv = page.locator(".mb-recent", { hasText: "LumaCV" });
    await expect(lumacv).toHaveAttribute("href", "https://lumacv.sahilbansal.net/");
    const [popup] = await Promise.all([page.waitForEvent("popup"), lumacv.click()]);
    expect(popup.url()).toContain("lumacv.sahilbansal.net");
    await popup.close();
    await expect(page.locator(".mb-tile", { hasText: "GitHub" })).toHaveAttribute("href", "https://github.com/sahilbnsll");
  });

  test("other pages have no intro", async ({ page }) => {
    await page.goto("/projects");
    expect((await state(page)).overlay).toBe("absent");
  });
});

test("phones get the page, no intro", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const page = await ctx.newPage();
  await page.goto("/");
  const s = await state(page);
  expect(s.overlay).toBe("none");
  expect(s.track).toBe(0);
  expect(s.position).not.toBe("sticky");
  await ctx.close();
});

test("reduced motion gets the page, no intro", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  const s = await state(page);
  expect(s.overlay).toBe("none");
  expect(s.track).toBe(0);
  await ctx.close();
});
