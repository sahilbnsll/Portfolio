import { expect, test, type Page } from "@playwright/test";

// The footer's drawn name (FooterWordmark): reveal, hover, click, the pivoting shutter, phone, reduced motion.

const toBottom = async (page: Page) => {
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await expect.poll(() => page.locator(".wordmark-rise").evaluate((el) => (el as HTMLElement).style.getPropertyValue("--p"))).toBe("1");
};
const words = (page: Page) => page.locator(".fw-svg");
const letters = (page: Page) => page.locator(".fw-letter");
const blades = (page: Page) => page.locator(".fw-shutter polygon").first();

test("the name is two drawn words, decorative, with the shutter as the N", async ({ page }) => {
  await page.goto("/privacy");
  await toBottom(page);
  await expect(words(page)).toHaveCount(2);
  // The heading link above already says the name; the drawing is hidden from assistive technology.
  expect(await page.locator(".wordmark-rise").evaluate((el) => !!el.closest("[aria-hidden=true]"))).toBe(true);
  // SAHIL is five letters, BANSAL is five letters plus the shutter.
  await expect(letters(page)).toHaveCount(10);
  await expect(page.locator(".fw-shutter")).toHaveCount(1);
  // One word per line stays the same height at every width.
  const heights = await words(page).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
  expect(Math.abs(heights[0] - heights[1])).toBeLessThanOrEqual(2);
});

test("letters settle one after another as the footer scrolls in", async ({ page }) => {
  await page.goto("/privacy");
  const start = await page
    .locator(".wordmark-rise")
    .evaluate((el) => el.parentElement!.getBoundingClientRect().top + scrollY - innerHeight + 60);
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), Math.max(0, start));
  // Mid-reveal each letter is at its own height.
  await expect
    .poll(async () => new Set(await page.locator(".fw-rise").evaluateAll((els) => els.map((e) => getComputedStyle(e).transform))).size)
    .toBeGreaterThan(3);
  await toBottom(page);
  const settled = await page.locator(".fw-rise").evaluateAll((els) => els.map((e) => getComputedStyle(e).transform));
  expect(settled.every((t) => t === "none" || /matrix\(1, 0, 0, 1, 0, 0\)/.test(t))).toBe(true);
});

test("hovering a letter lights it up and slices it, clicking flips it", async ({ page }) => {
  await page.goto("/privacy");
  await toBottom(page);
  const a = letters(page).nth(1); // the A in SAHIL
  const glow = a.locator(".fw-glow").first();
  expect(await glow.evaluate((el) => getComputedStyle(el).opacity)).toBe("0");
  await a.hover();
  await expect.poll(() => glow.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await expect.poll(() => a.locator(".fw-up").evaluate((el) => getComputedStyle(el).transform)).not.toBe("none");
  await a.click();
  await expect(a).toHaveClass(/is-flip/);
  await expect(a).not.toHaveClass(/is-flip/); // the class clears itself when the flip ends
});

test("the shutter's pivot follows the pointer, settles back, and a click turns it", async ({ page }) => {
  await page.goto("/privacy");
  await toBottom(page);
  const points = () => blades(page).getAttribute("points");
  const rest = await points();
  const box = (await page.locator(".fw-shutter").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.25, { steps: 6 });
  await expect.poll(points).not.toBe(rest);
  // Away from the name, the pivot eases home.
  await page.mouse.move(box.x + box.width / 2, box.y - 300, { steps: 4 });
  await expect.poll(points, { timeout: 5_000 }).toBe(rest);

  await page.locator(".fw-shutter").click();
  await expect.poll(points).not.toBe(rest);
});

test("nothing runs while the pointer is away", async ({ page }) => {
  await page.goto("/privacy");
  await toBottom(page);
  const a = await blades(page).getAttribute("points");
  await page.waitForTimeout(500);
  expect(await blades(page).getAttribute("points")).toBe(a);
});

test("on a phone the two words stack at the same letter height without overflow", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  await page.goto("/privacy");
  await toBottom(page);
  const boxes = await words(page).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
  expect(boxes[1].top).toBeGreaterThan(boxes[0].bottom - 1); // stacked
  // Same scale: height / viewBox width must match, so the letters are the same size.
  const scale = await words(page).evaluateAll((els) =>
    els.map((e) => e.getBoundingClientRect().width / (e as SVGSVGElement).viewBox.baseVal.width),
  );
  expect(Math.abs(scale[0] - scale[1])).toBeLessThan(0.02);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await context.close();
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("letters are in place, do not slice or flip, and the shutter stays at rest", async ({ page }) => {
    await page.goto("/privacy");
    expect(await page.locator(".fw-rise").first().evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    await toBottom(page);
    const a = letters(page).nth(1);
    await a.hover();
    expect(await a.locator(".fw-up").evaluate((el) => getComputedStyle(el).transitionDuration)).toMatch(/^(0s|1e-05s)/); // the global reduced-motion rule makes durations effectively zero
    await a.click();
    await expect(a).not.toHaveClass(/is-flip/);
    const rest = await blades(page).getAttribute("points");
    const box = (await page.locator(".fw-shutter").boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.2, { steps: 4 });
    await page.waitForTimeout(300);
    expect(await blades(page).getAttribute("points")).toBe(rest);
  });
});
