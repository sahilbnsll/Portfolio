import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import data from "../src/data/certifications.json";

// The certification cards (CertificationsSection): one link per credential, a curtain that opens on
// hover or keyboard focus, always open on touch screens, instant under reduced motion, both themes.

const CERTS = data.certifications;

const section = (page: Page) => page.locator("#certifications");
const cards = (page: Page) => section(page).locator('a[data-slot="cert-card"]');
const curtainOf = (card: Locator) => card.locator(".cert-curtain");

/** The curtain's clip-path with whitespace and zero units normalised, e.g. "polygon(0 0,100% 0,100% 100%,0 100%)". */
const clip = (curtain: Locator) =>
  curtain.evaluate((el) =>
    getComputedStyle(el)
      .clipPath.replace(/(\d)px/g, "$1")
      .replace(/\s+/g, " ")
      .replace(/\s*,\s*/g, ",")
      .trim(),
  );
const FULL = "polygon(0 0,100% 0,100% 100%,0 100%)";
const COLLAPSED = "polygon(50% 0,50% 0,50% 100%,50% 100%)";

const luminance = (rgb: string) => {
  const [r, g, b] = (rgb.match(/[\d.]+/g) ?? ["0", "0", "0"]).slice(0, 3).map(Number);
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

const gotoCerts = async (page: Page) => {
  await page.goto("/");
  await section(page).scrollIntoViewIfNeeded();
  await expect(cards(page)).toHaveCount(CERTS.length);
};

test("a headed list of three links that open the credentials in a new tab", async ({ page }) => {
  await gotoCerts(page);
  await expect(section(page).getByRole("heading", { level: 2, name: /^certifications$/i })).toBeVisible();
  await expect(section(page).locator("ul > li")).toHaveCount(3);

  const links = cards(page);
  for (let i = 0; i < CERTS.length; i++) {
    const card = links.nth(i);
    await expect(card).toHaveAttribute("href", CERTS[i].credentialUrl);
    await expect(card).toHaveAttribute("target", "_blank");
    await expect(card).toHaveAttribute("rel", /noopener/);
    await expect(card.locator("h3")).toHaveText(CERTS[i].name);
    await expect(card).toContainText(`Issued ${CERTS[i].issueDate}`);
    await expect(card).toContainText(CERTS[i].organization);
    // The only text that says it opens in a new tab is for assistive tech.
    await expect(card.locator(".sr-only")).toHaveText("(opens in a new tab)");
    // One accessible link per credential, named by what is in it.
    await expect(section(page).getByRole("link", { name: new RegExp(CERTS[i].name) })).toHaveCount(1);
  }
});

test("each card shows its issuer's mark on a white plate, decorative, with the brand colour on top", async ({ page }) => {
  await gotoCerts(page);
  const accents = ["rgb(255, 153, 0)", "rgb(255, 108, 55)", "rgb(0, 82, 204)"];
  for (let i = 0; i < CERTS.length; i++) {
    const card = cards(page).nth(i);
    const plate = card.locator('span[aria-hidden="true"]').filter({ has: page.locator("img, svg") });
    await expect(plate).toHaveCount(1);
    expect(await plate.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(255, 255, 255)");

    const mark = plate.locator("img, svg");
    await expect(mark).toHaveCount(1);
    const box = (await mark.boundingBox())!;
    expect(box.width).toBeGreaterThan(8);
    expect(box.height).toBeGreaterThan(8);
    const plateBox = (await plate.boundingBox())!;
    expect(box.width).toBeLessThanOrEqual(plateBox.width);
    if (await mark.evaluate((el) => el.tagName === "IMG")) {
      // Decorative image (the issuer is named in text) that actually loaded.
      await expect(mark).toHaveAttribute("alt", "");
      await expect.poll(() => mark.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }

    // The thin strip across the top of the card carries the brand colour.
    const strip = card.locator('> span[aria-hidden="true"]').first();
    expect(await strip.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(accents[i]);
  }
});

test("hovering a card opens its curtain from the middle, leaving closes it", async ({ page }) => {
  await gotoCerts(page);
  expect(await page.evaluate(() => matchMedia("(hover: hover)").matches)).toBe(true);
  const card = cards(page).first();
  const curtain = curtainOf(card);

  expect(await clip(curtain)).toBe(COLLAPSED);
  await card.hover();
  await expect.poll(() => clip(curtain)).toBe(FULL);

  // The others stay shut while one is open.
  expect(await clip(curtainOf(cards(page).nth(1)))).toBe(COLLAPSED);

  await page.mouse.move(2, 2);
  await expect.poll(() => clip(curtain)).toBe(COLLAPSED);
});

test("keyboard focus opens the curtain too", async ({ page }) => {
  await gotoCerts(page);
  const card = cards(page).nth(1);
  const curtain = curtainOf(card);
  expect(await clip(curtain)).toBe(COLLAPSED);

  // A key press first, so the focus that follows counts as keyboard focus (:focus-visible).
  await page.keyboard.press("Shift");
  await card.focus();
  await expect(card).toBeFocused();
  expect(await card.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
  await expect.poll(() => clip(curtain)).toBe(FULL);

  // Tabbing on moves focus to the next card: this one closes, that one opens.
  await page.keyboard.press("Tab");
  await expect(cards(page).nth(2)).toBeFocused();
  await expect.poll(() => clip(curtain)).toBe(COLLAPSED);
  await expect.poll(() => clip(curtainOf(cards(page).nth(2)))).toBe(FULL);
});

test("the summary, ID and verify line are in the DOM and the accessibility tree while the curtain is shut", async ({ page }) => {
  await gotoCerts(page);
  for (let i = 0; i < CERTS.length; i++) {
    const card = cards(page).nth(i);
    expect(await clip(curtainOf(card))).toBe(COLLAPSED);
    await expect(card).toContainText(CERTS[i].summary);
    await expect(card).toContainText(CERTS[i].credentialId);
    await expect(card).toContainText(/Verify on [a-z.]+\.[a-z]+/);
    // The curtain is clipped, not hidden: it keeps its box and is not display:none or visibility:hidden.
    const style = await curtainOf(card).evaluate((el) => {
      const s = getComputedStyle(el);
      return { display: s.display, visibility: s.visibility };
    });
    expect(style).toEqual({ display: "flex", visibility: "visible" });
  }
  // The link's accessible name carries the summary, so a screen reader announces it with the name.
  const accessible = await section(page).getByRole("link", { name: new RegExp(CERTS[0].summary.slice(0, 20)) }).count();
  expect(accessible).toBe(1);
});

test("on a touch screen the curtain is always open, the ID is gone and the cards stack", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await gotoCerts(page);
  const hoverNone = await page.evaluate(() => matchMedia("(hover: none)").matches);
  test.skip(!hoverNone, "this Chromium emulation does not report (hover: none) for touch contexts");

  for (let i = 0; i < CERTS.length; i++) {
    const card = cards(page).nth(i);
    await expect.poll(() => clip(curtainOf(card))).toBe(FULL);
    expect(await card.locator(".cert-idle").evaluate((el) => getComputedStyle(el).display)).toBe("none");
    await expect(curtainOf(card)).toContainText(CERTS[i].summary);
    await expect(curtainOf(card)).toBeVisible();
  }

  // One column: every card has the same left edge and they are stacked top to bottom.
  const boxes = await cards(page).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
  expect(new Set(boxes.map((b) => Math.round(b.left))).size).toBe(1);
  for (let i = 1; i < boxes.length; i++) expect(boxes[i].top).toBeGreaterThanOrEqual(boxes[i - 1].bottom - 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await context.close();
});

test("with reduced motion the curtain has no transition and still opens on hover", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await gotoCerts(page);
  const card = cards(page).first();
  const curtain = curtainOf(card);

  const seconds = async () => parseFloat(await curtain.evaluate((el) => getComputedStyle(el).transitionDuration));
  expect(await seconds()).toBeLessThan(0.001);
  expect(await clip(curtain)).toBe(COLLAPSED);

  await card.hover();
  await expect.poll(() => clip(curtain)).toBe(FULL);
  expect(await seconds()).toBeLessThan(0.001);

  await page.mouse.move(2, 2);
  await expect.poll(() => clip(curtain)).toBe(COLLAPSED);
  await context.close();
});

test("the curtain follows the theme: dark ink on a light card, light ink on a dark card", async ({ browser }) => {
  const colours: Record<string, { bg: string; fg: string }> = {};
  for (const theme of ["light", "dark"] as const) {
    const context = await browser.newContext();
    await context.addInitScript((t) => localStorage.setItem("theme", t), theme);
    const page = await context.newPage();
    await gotoCerts(page);
    expect(await page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(theme === "dark");
    colours[theme] = await curtainOf(cards(page).first()).evaluate((el) => {
      const s = getComputedStyle(el);
      return { bg: s.backgroundColor, fg: s.color };
    });
    await context.close();
  }

  expect(colours.dark.bg).not.toBe(colours.light.bg);
  for (const theme of ["light", "dark"] as const) {
    const { bg, fg } = colours[theme];
    expect(bg, `${theme} background and text differ`).not.toBe(fg);
    // Enough contrast to read (WCAG ratio of at least 4.5).
    const [hi, lo] = [luminance(bg), luminance(fg)].sort((a, b) => b - a);
    expect((hi + 0.05) / (lo + 0.05), `${theme} contrast`).toBeGreaterThanOrEqual(4.5);
  }
  // The panel is the opposite of the page: dark on light, light on dark.
  expect(luminance(colours.light.bg)).toBeLessThan(0.5);
  expect(luminance(colours.dark.bg)).toBeGreaterThan(0.5);
});

for (const theme of ["light", "dark"] as const) {
  test(`the section has no serious accessibility violations with a card open (${theme})`, async ({ browser }) => {
    test.setTimeout(90_000);
    const context = await browser.newContext({ reducedMotion: "reduce" });
    await context.addInitScript((t) => localStorage.setItem("theme", t), theme);
    const page = await context.newPage();
    await gotoCerts(page);
    await page.waitForTimeout(800); // the section's arrival animation

    const card = cards(page).nth(1);
    await card.hover();
    await expect.poll(() => clip(curtainOf(card))).toBe(FULL);

    const results = await new AxeBuilder({ page })
      .include("#certifications")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    const summary = (vs: typeof results.violations) =>
      vs.map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target.join(" ")}`);
    const minor = results.violations.filter((v) => !blocking.includes(v));
    if (minor.length) console.log(`[a11y certifications ${theme}] non-blocking:\n  ` + summary(minor).join("\n  "));
    expect(summary(blocking)).toEqual([]);
    await context.close();
  });
}
