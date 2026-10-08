import { expect, test, type Page } from "@playwright/test";

// The smooth cursor (SmoothCursor): appears on the first mouse move, follows the pointer, changes
// mode over links and text fields, presses in on click, and stays out of the way on touch screens.

const cursor = (page: Page) => page.locator("[data-smooth-cursor]");
const html = (page: Page) => page.locator("html");

// The element has size 0 and its transform origin is its top-left corner, so its box is the tip.
const tip = (page: Page) =>
  cursor(page).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top };
  });
// Scale and rotation (degrees) read back from the computed transform matrix.
const pose = (page: Page) =>
  cursor(page).evaluate((el) => {
    const t = getComputedStyle(el).transform;
    const m = t === "none" ? [1, 0, 0, 1, 0, 0] : t.match(/matrix\(([^)]+)\)/)![1].split(",").map(Number);
    return { scale: Math.hypot(m[0], m[1]), rotate: (Math.atan2(m[1], m[0]) * 180) / Math.PI };
  });
const opacity = (page: Page) => cursor(page).evaluate((el) => getComputedStyle(el).opacity);

const centerOf = async (page: Page, selector: string) => {
  const box = (await page.locator(selector).first().boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
const moveTo = async (page: Page, at: { x: number; y: number }) => page.mouse.move(at.x, at.y, { steps: 4 });
// Rest the pointer on the page title (plain text, so mode "idle"), after scrolling back to the top.
const toIdle = async (page: Page) => {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await moveTo(page, await centerOf(page, "h1"));
};
// The first mouse move only counts once the page has hydrated, so keep nudging until the arrow shows.
const wake = async (page: Page) => {
  await expect(page.locator("h1").first()).toBeVisible();
  let i = 0;
  await expect
    .poll(async () => {
      await toIdle(page);
      await page.mouse.move(40 + (i++ % 2) * 30, 300);
      return cursor(page).count();
    })
    .toBe(1);
  await toIdle(page);
};
const near = (page: Page, at: { x: number; y: number }, tol = 6) =>
  expect
    .poll(async () => {
      const t = await tip(page);
      return Math.max(Math.abs(t.x - at.x), Math.abs(t.y - at.y));
    })
    .toBeLessThan(tol);
const projectsLink = (page: Page) =>
  page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /projects/i }).first();

test("is absent until the first mouse move, then shows and hides the native cursor", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(cursor(page)).toHaveCount(0);
  await expect(html(page)).not.toHaveClass(/has-smooth-cursor/);

  await wake(page);
  await expect(html(page)).toHaveClass(/has-smooth-cursor/);
  await expect(cursor(page)).toHaveAttribute("data-mode", "idle");
  await expect.poll(() => opacity(page)).toBe("1"); // visible, not just mounted
  expect(await page.locator("h1").first().evaluate((el) => getComputedStyle(el).cursor)).toBe("none");
  expect(await page.locator("body").evaluate((el) => getComputedStyle(el).cursor)).toBe("none");
});

test("the arrow follows the pointer and turns to face the way it travelled", async ({ page }) => {
  await page.goto("/");
  await wake(page);
  const a = { x: 300, y: 250 };
  const b = { x: 760, y: 420 };
  await moveTo(page, a);
  await near(page, a);
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await near(page, b);
  // Down and to the right (about 20 degrees below horizontal): the upward arrow turns to about 110.
  const heading = async () => (((await pose(page)).rotate % 360) + 360) % 360;
  await expect.poll(heading).toBeGreaterThan(85);
  await expect.poll(heading).toBeLessThan(135);
  // It keeps its heading when the pointer stops instead of straightening.
  await page.waitForTimeout(600);
  expect(await heading()).toBeGreaterThan(85);
  expect(await heading()).toBeLessThan(135);
});

test("grows over a link and returns to idle over plain content", async ({ page }) => {
  await page.goto("/");
  const link = projectsLink(page);
  await expect(link).toBeVisible();
  await wake(page);
  await expect(cursor(page)).toHaveAttribute("data-mode", "idle");

  await link.hover();
  await expect(cursor(page)).toHaveAttribute("data-mode", "link");
  await expect.poll(async () => (await pose(page)).scale).toBeGreaterThan(1.1);
  expect(await opacity(page)).toBe("1");

  await wake(page);
  await expect(cursor(page)).toHaveAttribute("data-mode", "idle");
  await expect.poll(async () => (await pose(page)).scale).toBeLessThan(1.1);
});

test("home page buttons use link mode too", async ({ page }) => {
  await page.goto("/");
  await wake(page);
  const control = page
    .getByRole("button", { name: /copy email/i })
    .or(page.getByRole("link", { name: /download resume/i }))
    .first();
  await control.scrollIntoViewIfNeeded();
  await control.hover();
  await expect(cursor(page)).toHaveAttribute("data-mode", "link");
});

test("fades out over a text field, which keeps the native cursor, and comes back after", async ({ page }) => {
  await page.goto("/contact");
  const email = page.locator("#contact-email");
  await expect(email).toBeVisible();
  await wake(page);
  await expect.poll(() => opacity(page)).toBe("1");

  await email.hover();
  await expect(cursor(page)).toHaveAttribute("data-mode", "hidden");
  await expect.poll(() => opacity(page)).toBe("0");
  expect(await email.evaluate((el) => getComputedStyle(el).cursor)).not.toBe("none");
  await expect(email).toHaveValue(""); // hovering only; nothing typed or submitted

  await wake(page);
  await expect(cursor(page)).toHaveAttribute("data-mode", "idle");
  await expect.poll(() => opacity(page)).toBe("1");
});

test("presses in while the button is held and springs back on release", async ({ page }) => {
  await page.goto("/");
  await wake(page);
  await expect(cursor(page)).toHaveAttribute("data-mode", "idle");
  // Wait for the move squeeze to settle at rest size.
  await expect.poll(async () => (await pose(page)).scale).toBeGreaterThan(0.99);
  await page.mouse.down();
  await expect.poll(async () => (await pose(page)).scale).toBeLessThan(0.92);
  await page.mouse.up();
  await expect.poll(async () => (await pose(page)).scale).toBeGreaterThan(0.99);
});

test("does not intercept clicks, is hidden from assistive tech and sits above dialogs", async ({ page }) => {
  await page.goto("/");
  await wake(page);
  await expect(cursor(page)).toHaveAttribute("aria-hidden", "true");
  const style = await cursor(page).evaluate((el) => {
    const s = getComputedStyle(el);
    return { events: s.pointerEvents, position: s.position, z: Number(s.zIndex) };
  });
  expect(style.events).toBe("none");
  expect(style.position).toBe("fixed");
  expect(style.z).toBeGreaterThanOrEqual(3000);
  // The arrow's tip sits on the link, yet a click goes through to the link.
  const link = projectsLink(page);
  await link.hover();
  await expect(cursor(page)).toHaveAttribute("data-mode", "link");
  await near(page, await centerOf(page, 'nav[aria-label="Primary"] a[href="/projects"]'), 8);
  await link.click();
  await expect(page).toHaveURL(/\/projects/, { timeout: 30_000 }); // the first visit compiles the page on the dev server
});

test("touch screens never get the arrow or lose their cursor", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("h1").first()).toBeVisible();
  expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
  await page.mouse.move(100, 200, { steps: 3 });
  await page.touchscreen.tap(100, 300);
  await page.waitForTimeout(300);
  await expect(page.locator("[data-smooth-cursor]")).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveClass(/has-smooth-cursor/);
  await context.close();
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("sits on the pointer at once, without turning or squeeze", async ({ page }) => {
    await page.goto("/");
    await wake(page);
    // Far apart jumps down the left margin (the map and photo deck on the right keep the native cursor).
    await page.mouse.move(24, 600, { steps: 1 });
    await near(page, { x: 24, y: 600 }, 3);
    await page.mouse.move(24, 160, { steps: 1 });
    await page.mouse.move(60, 420, { steps: 1 });
    await near(page, { x: 60, y: 420 }, 3);
    const p = await pose(page);
    expect(Math.abs(p.rotate)).toBeLessThan(0.5); // never turns
    expect(p.scale).toBeGreaterThan(0.99);
    expect(p.scale).toBeLessThan(1.01);
    await expect.poll(() => opacity(page)).toBe("1");
  });
});
