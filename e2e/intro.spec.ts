import { expect, test, type Page } from "@playwright/test";

// The home page's MacBook intro (src/components/intro, src/lib/intro.ts): a scroll-driven scene
// over the live page. Every other spec runs with it off (playwright.config.ts); these turn it on.
// WebGL stays off here: these test the CSS laptop (also the fallback where WebGL is missing);
// e2e/webgl.spec.ts tests the 3D laptop.
test.use({
  storageState: { cookies: [], origins: [{ origin: "http://localhost:3000", localStorage: [{ name: "gl", value: "off" }] }] },
});

/** The home page once its loading curtain (IntroLoader) has lifted, as a visitor first meets it. */
const openHome = async (page: Page) => {
  await page.goto("/");
  await page.locator(".mb-loader").waitFor({ state: "detached", timeout: 45_000 });
};

const state = (page: Page) =>
  page.evaluate(() => {
    const overlay = document.querySelector<HTMLElement>(".mb-overlay");
    const page = document.querySelector<HTMLElement>(".mb-page")!;
    return {
      overlay: overlay ? getComputedStyle(overlay).display : "absent",
      finished: document.documentElement.classList.contains("mb-finished"),
      track: document.querySelector<HTMLElement>(".mb-track")?.offsetHeight ?? 0,
      position: getComputedStyle(page).position,
      transform: getComputedStyle(page).transform,
      pageTop: Math.round(page.getBoundingClientRect().top),
      scrollY: Math.round(window.scrollY),
      innerHeight,
    };
  });

test.describe("desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("starts as a shut laptop over a held, hidden page and hands over to the page itself", async ({ page }) => {
    await openHome(page);
    const start = await state(page);
    expect(start.overlay).toBe("block");
    expect(start.position).toBe("sticky");
    expect(start.track).toBe(Math.round(start.innerHeight * 3.2));
    expect(start.transform).not.toBe("none"); // scaled into the Safari window
    await expect(page.locator(".mb-title")).toContainText("Sahil Bansal");

    // Reaching the end of the scroll room ends the intro for the visit, without moving the page.
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), start.track);
    await expect.poll(async () => (await state(page)).finished).toBe(true);
    const end = await state(page);
    expect(end.overlay).toBe("none");
    expect(end.transform).toBe("none");
    expect(end.scrollY).toBe(0);
    expect(end.pageTop).toBe(0);
  });

  test("once finished, scrolling back up shows the page, not the laptop; a reload starts again", async ({ page }) => {
    await openHome(page);
    const { track } = await state(page);
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), track);
    await expect.poll(async () => (await state(page)).finished).toBe(true);
    await page.evaluate(() => window.scrollTo({ top: 2000, behavior: "instant" }));
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    expect((await state(page)).overlay).toBe("none");

    await page.reload();
    const again = await state(page);
    expect(again.finished).toBe(false);
    expect(again.overlay).toBe("block");
    expect(again.scrollY).toBe(0);
  });

  test("Skip intro goes straight to the top of the page", async ({ page }) => {
    await openHome(page);
    await page.getByRole("button", { name: "Skip intro" }).click();
    await expect.poll(async () => (await state(page)).finished).toBe(true);
    await expect.poll(async () => (await state(page)).scrollY).toBe(0);
  });

  test("a link to a home section goes straight to the section, no intro", async ({ page }) => {
    await page.goto("/#architecture");
    expect((await state(page)).overlay).toBe("none");
    await expect
      .poll(() => page.evaluate(() => Math.round(document.getElementById("architecture")!.getBoundingClientRect().top)), { timeout: 15_000 })
      .toBeLessThan(200);
  });

  test("Safari's start page links to the real profiles and projects", async ({ page }) => {
    await openHome(page);
    // Safari is open on its start page here (see the timeline in macbook-intro.css).
    await page.evaluate(() => window.scrollTo({ top: 1.65 * innerHeight, behavior: "instant" }));
    await page.waitForTimeout(400);
    const lumacv = page.locator(".mb-overlay .mb-recent", { hasText: "LumaCV" });
    await expect(lumacv).toHaveAttribute("href", "https://lumacv.sahilbansal.net/");
    // The click opens a new tab asking for the project (whether that site loads here depends on the network).
    const [request] = await Promise.all([
      page.context().waitForEvent("request", (r) => r.url().includes("lumacv.sahilbansal.net")),
      lumacv.click(),
    ]);
    expect(request.url()).toContain("lumacv.sahilbansal.net");
    await expect(page.locator(".mb-overlay .mb-tile", { hasText: "GitHub" })).toHaveAttribute("href", "https://github.com/sahilbnsll");
  });

  test("the menu bar clock shows the visitor's own time", async ({ page }) => {
    await openHome(page);
    const expected = await page.evaluate(() => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date()));
    // Filled in once the page's scripts run (the server cannot know the visitor's time).
    await expect(page.locator(".mb-overlay .mb-clock")).toContainText(expected.split(/\s/)[0]); // "11:46" (locales put different spaces before AM/PM)
  });

  test("past the footer the page shrinks back into the laptop, which closes on a thank-you note", async ({ page }) => {
    await openHome(page);
    const { track } = await state(page);
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), track);
    await expect.poll(async () => (await state(page)).finished).toBe(true);

    const outro = () =>
      page.evaluate(() => {
        const vh = innerHeight;
        const max = document.documentElement.scrollHeight - vh;
        const pageEl = document.querySelector<HTMLElement>(".mb-page")!;
        const link = document.querySelector<HTMLElement>(".mb-outro-link")!;
        const r = link.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return {
          max,
          track: document.querySelector<HTMLElement>(".mb-outro-track")!.offsetHeight / vh,
          visibility: getComputedStyle(document.querySelector(".mb-outro")!).visibility,
          // Opacity too: parts inside the outro set their own visibility, which a hidden parent can't stop
          opacity: getComputedStyle(document.querySelector(".mb-outro")!).opacity,
          pageBottom: Math.round(pageEl.getBoundingClientRect().bottom - vh),
          linkClickable: !!hit && link.contains(hit), // the link or its icon
        };
      });

    // Just before the outro: the footer at the bottom of the window, the outro not showing.
    const before = await outro();
    expect(before.track).toBeCloseTo(2.8, 1); // a 0.6-screen pause on the footer, then the 2.2-screen outro

    // Mid-pause: the footer is pinned in full view and its name still answers the pointer.
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), before.max - 2.5 * 900);
    const paused = await outro();
    expect(paused.visibility).toBe("hidden");
    expect(Math.abs(paused.pageBottom)).toBeLessThanOrEqual(2);
    const letter = page.locator(".fw-letter").nth(2);
    await letter.hover();
    await expect.poll(() => letter.locator(".fw-up").evaluate((el) => getComputedStyle(el).transform)).not.toBe("none");

    // While the page shrinks into Safari it still answers the pointer.
    await page.mouse.move(5, 5);
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), before.max - 2.2 * 900 + 0.3 * 900);
    await page.waitForTimeout(300);
    const small = page.locator(".fw-letter").nth(4);
    await small.hover({ force: true });
    await expect.poll(() => small.locator(".fw-up").evaluate((el) => getComputedStyle(el).transform)).not.toBe("none");
    expect(before.opacity).toBe("0"); // right after the intro, nothing of the outro covers the page
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), before.max - 2.2 * 900 - 1);
    const atFooter = await outro();
    expect(atFooter.visibility).toBe("hidden");
    expect(Math.abs(atFooter.pageBottom)).toBeLessThanOrEqual(2);

    // The end: the lid is shut and the note's links take clicks.
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), before.max);
    await expect.poll(async () => (await outro()).linkClickable).toBe(true);
    expect((await outro()).visibility).toBe("visible");
    expect((await outro()).opacity).toBe("1");
    await expect(page.getByRole("navigation", { name: "Get in touch" })).toBeVisible();

    // "Back to top" goes all the way up, through the outro played backwards.
    await page.getByRole("button", { name: "Back to top" }).click();
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY)), { timeout: 15_000 }).toBe(0);
  });

  test("other pages have no intro", async ({ page }) => {
    await page.goto("/projects");
    expect((await state(page)).overlay).toBe("absent");
  });
});

test("phones get the page, no intro", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const page = await ctx.newPage();
  await openHome(page);
  const s = await state(page);
  expect(s.overlay).toBe("none");
  expect(s.track).toBe(0);
  expect(s.position).not.toBe("sticky");
  await ctx.close();
});

test("reduced motion gets the page, no intro", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await openHome(page);
  const s = await state(page);
  expect(s.overlay).toBe("none");
  expect(s.track).toBe(0);
  await ctx.close();
});
