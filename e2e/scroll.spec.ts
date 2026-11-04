import { expect, test, type Page } from "@playwright/test";

// Phase 5: scroll-linked moments driven by --p from src/lib/scroll-progress.ts.

const p = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => Number((el as HTMLElement).style.getPropertyValue("--p") || "NaN"));

const scrollTo = async (page: Page, y: number) => {
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
  await page.waitForTimeout(250);
};

test("article reading progress follows the scroll position", async ({ page }) => {
  await page.goto("/blog/frontend-is-not-a-security-boundary"); // the longest in-site article
  await page.setViewportSize({ width: 390, height: 600 }); // phone: the body is longer than the screen
  const bar = '[aria-hidden="true"].fixed.origin-left';
  await expect.poll(() => p(page, bar)).toBeLessThan(1);
  const atTop = await p(page, bar);
  const bodyTop = await page.locator("#article-body").evaluate((el) => el.getBoundingClientRect().top + scrollY);
  await scrollTo(page, bodyTop);
  const mid = await p(page, bar);
  expect(mid).toBeGreaterThan(atTop);
  expect(mid).toBeLessThan(1);
  await scrollTo(page, await page.evaluate(() => document.documentElement.scrollHeight));
  await expect.poll(() => p(page, bar)).toBe(1);
});

test("footer wordmark rises into place as the footer enters", async ({ page }) => {
  await page.goto("/privacy");
  const rise = ".wordmark-rise";
  // Footer just entering from the bottom: wordmark still offset.
  const start = await page.locator(rise).evaluate((el) => el.parentElement!.getBoundingClientRect().top + scrollY - innerHeight + 10);
  await scrollTo(page, Math.max(0, start));
  const entering = await p(page, rise);
  expect(entering).toBeLessThan(1);
  await scrollTo(page, await page.evaluate(() => document.documentElement.scrollHeight));
  await expect.poll(() => p(page, rise)).toBe(1);
  expect(await page.locator(rise).evaluate((el) => getComputedStyle(el).transform)).toMatch(/matrix\(1, 0, 0, 1, 0, 0\)|none|matrix3d\(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -?0\.000\d+, 0, 0, 0, 1\)/);
});

// Real time on purpose: Playwright's fake clock does not drive framer-motion's frame loop.
test("the theme cord sways as a hint until it has been used once", async ({ page }) => {
  test.setTimeout(60_000);
  const angles = async () => {
    const seen = new Set<string>();
    const until = Date.now() + 8_500; // one full 7 s cycle plus the 1.6 s swing
    while (Date.now() < until) {
      seen.add(await page.locator('[style*="-10rem"]').first().evaluate((el) => (el as HTMLElement).style.transform));
      await page.waitForTimeout(150);
    }
    return [...seen].filter((t) => /rotate\(-?[1-9]/.test(t));
  };

  await page.goto("/privacy");
  expect((await angles()).length).toBeGreaterThan(0);

  // Using the switch once ends the hint for good.
  await page.getByRole("button", { name: /switch to (light|dark) theme/i }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("theme-cord-used"))).toBe("1");
  await page.reload();
  expect(await angles()).toEqual([]);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("the wordmark is shown in place", async ({ page }) => {
    await page.goto("/privacy");
    expect(await page.locator(".wordmark-rise").evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  });
});
