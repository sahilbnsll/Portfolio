import AxeBuilder from "@axe-core/playwright";
import { expect, test, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// The project cards (ProjectCard + Projects grid): whole-card link, links above it, keyboard focus ring,
// hover lift and zoom (hover-capable pointers only), touch, category filter, home grid and axe.

type Project = { name: string; slug: string; category: string; links?: { name: string; href: string }[] };
const PROJECTS: Project[] = JSON.parse(readFileSync(join(process.cwd(), "src/data/projects.json"), "utf8")).projects;
const bySlug = (name: string) => PROJECTS.find((p) => p.name === name)!;
const CATEGORIES = [...new Set(PROJECTS.map((p) => p.category))];

const cards = (page: Page) => page.locator('article[data-slot="project-card"]');
const waitForCards = async (page: Page, count: number) => {
  await expect(cards(page)).toHaveCount(count);
  // Wait for the staggered arrival animation to finish (the grid cell wrappers fade in).
  await expect
    .poll(() => cards(page).evaluateAll((els) => els.every((el) => getComputedStyle(el.parentElement!).opacity === "1")))
    .toBe(true);
};

/** Effective Y translation and scale of an element, whether Tailwind used `transform` or the individual `translate`/`scale` properties. */
const motion = (loc: Locator) =>
  loc.evaluate((el) => {
    const cs = getComputedStyle(el);
    let ty = 0;
    let scale = 1;
    if (cs.transform && cs.transform !== "none") {
      const m = new DOMMatrixReadOnly(cs.transform);
      ty += m.f;
      scale *= m.a;
    }
    if (cs.translate && cs.translate !== "none") {
      const parts = cs.translate.split(" ");
      ty += parseFloat(parts[1] ?? "0") || 0;
    }
    if (cs.scale && cs.scale !== "none") scale *= parseFloat(cs.scale.split(" ")[0]);
    return { ty, scale, transform: cs.transform, translate: cs.translate, scaleProp: cs.scale };
  });

/** A point on the card's description text: inside the card, not on any link. */
const emptyPoint = async (card: Locator) => {
  await card.scrollIntoViewIfNeeded();
  const box = (await card.locator("p.line-clamp-3").boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const openProjects = async (page: Page, count = PROJECTS.length) => {
  await page.goto("/projects");
  await waitForCards(page, count);
};

test("the /projects page shows every project as a 16:9 card, equal in height per row", async ({ page }) => {
  await openProjects(page);
  const names = await cards(page).locator("h3").allTextContents();
  expect(names.sort()).toEqual(PROJECTS.map((p) => p.name).sort());

  for (const card of await cards(page).all()) {
    const name = (await card.locator("h3").textContent())!;
    const project = bySlug(name);
    expect(project, `${name} is in projects.json`).toBeTruthy();
    const link = card.locator("h3 a");
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute("href", `/projects/${project.slug}`);
    // Exactly one link goes to the case study; the others are the project's own external links.
    await expect(card.locator('a[href^="/projects/"]')).toHaveCount(1);
    await expect(card.locator(".aspect-video img")).toHaveAttribute("alt", `${name}: project preview`);
  }

  const aspects = await cards(page).locator(".aspect-video").evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return r.width / r.height;
    }),
  );
  for (const a of aspects) expect(Math.abs(a - 16 / 9)).toBeLessThan(0.02);

  // Cards that share a row stretch to the same height.
  const rects = await cards(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
  // (rows are told apart by their top edge in the unscrolled page)
  const rows = new Map<number, number[]>();
  for (const r of rects) {
    const key = Math.round(r.top / 4);
    const list = rows.get(key) ?? [];
    list.push(r.height);
    rows.set(key, list);
  }
  expect(rows.size).toBeGreaterThan(1);
  for (const heights of rows.values()) expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
});

test("clicking an empty part of a card opens its case study; its own links stay clickable", async ({ page, context }) => {
  await openProjects(page);
  const first = cards(page).first();
  const name = (await first.locator("h3").textContent())!;
  const { x, y } = await emptyPoint(first);
  await page.mouse.click(x, y);
  await page.waitForURL(`**/projects/${bySlug(name).slug}`);

  // A card's external link opens a new tab and leaves this page where it is.
  await context.route("**/*", (route) => {
    const url = route.request().url();
    return url.startsWith("http://localhost:3000") ? route.fallback() : route.abort();
  });
  await openProjects(page);
  const withLinks = cards(page).filter({ has: page.locator('a[target="_blank"]') }).first();
  const external = withLinks.locator('a[target="_blank"]').first();
  await expect(external).toHaveAttribute("rel", /noopener/);
  await expect(external.locator(".sr-only")).toHaveText("(opens in a new tab)");
  const before = page.url();
  const popup = context.waitForEvent("page");
  await external.click(); // not intercepted by the stretched link: the links sit above it
  const opened = await popup;
  await opened.close();
  expect(page.url()).toBe(before);
});

test("each card is one tab stop plus one per own link, and focus draws a ring around the card", async ({ page }) => {
  await openProjects(page);
  for (const card of await cards(page).all()) {
    const name = (await card.locator("h3").textContent())!;
    const own = bySlug(name).links?.length ?? 0;
    await expect(card.locator("a[href], button, [tabindex]:not([tabindex='-1'])"), name).toHaveCount(1 + own);
  }

  const first = cards(page).first();
  const resting = await first.evaluate((el) => getComputedStyle(el).boxShadow);
  await page.locator("h1").first().focus();
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    if (await first.evaluate((el) => el.contains(document.activeElement))) break;
  }
  const link = first.locator("h3 a");
  await expect(link).toBeFocused();
  await expect(first).toHaveCSS("box-shadow", /rgb/);
  const focused = await first.evaluate((el) => getComputedStyle(el).boxShadow);
  expect(focused).not.toBe("none");
  expect(focused).not.toBe(resting);
  // The link draws no visible outline of its own (only the global transparent one kept for forced colours): the card is the indicator.
  expect(await link.evaluate((el) => getComputedStyle(el).outlineColor)).toBe("rgba(0, 0, 0, 0)");
  // Enter follows the stretched link.
  await page.keyboard.press("Enter");
  await page.waitForURL(/\/projects\/[a-z0-9-]+$/);
});

test.describe("hover-capable pointer", () => {
  test("the card lifts about 4px and the picture zooms toward 1.04, then both settle back", async ({ page }) => {
    await openProjects(page);
    expect(await page.evaluate(() => matchMedia("(hover: hover)").matches)).toBe(true);
    const card = cards(page).nth(1);
    const img = card.locator(".aspect-video img");
    await card.scrollIntoViewIfNeeded();
    // The grid starts below the 3D carousel: wait for the card to finish arriving (MotionEngine) first.
    await expect(card).toHaveAttribute("data-revealed", "", { timeout: 15_000 });
    expect((await motion(card)).ty).toBe(0);
    expect((await motion(img)).scale).toBe(1);

    await card.hover();
    await expect.poll(async () => (await motion(card)).ty, { timeout: 5_000 }).toBeGreaterThan(-5);
    await expect.poll(async () => (await motion(card)).ty).toBeLessThan(-3);
    await expect.poll(async () => (await motion(img)).scale, { timeout: 5_000 }).toBeGreaterThan(1.03);
    expect((await motion(img)).scale).toBeLessThan(1.05);

    await page.mouse.move(2, 2);
    await expect.poll(async () => (await motion(card)).ty, { timeout: 5_000 }).toBe(0);
    await expect.poll(async () => (await motion(img)).scale, { timeout: 5_000 }).toBe(1);
  });

  test("the lift is animated, not a jump", async ({ page }) => {
    await openProjects(page);
    const card = cards(page).first();
    await card.scrollIntoViewIfNeeded();
    await expect(card).toHaveAttribute("data-revealed", "", { timeout: 15_000 });
    const props = await card.evaluate((el) => getComputedStyle(el).transitionProperty);
    // Whichever property carries the lift (`transform`, or the `translate` that Tailwind v4 uses) must be transitioned.
    const m = await (async () => {
      await card.hover();
      return motion(card);
    })();
    const lifted = m.translate !== "none" ? "translate" : "transform";
    expect(props.includes(lifted) || props.includes("all"), `transition-property "${props}" must include ${lifted}`).toBe(true);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("hovering a card neither lifts it nor zooms its picture", async ({ page }) => {
    await openProjects(page);
    const card = cards(page).nth(1);
    const img = card.locator(".aspect-video img");
    await card.scrollIntoViewIfNeeded();
    await card.hover();
    await page.waitForTimeout(900);
    const c = await motion(card);
    const i = await motion(img);
    expect(c.ty).toBe(0);
    expect(i.scale).toBe(1);
  });
});

test.describe("touch", () => {
  const touch = async (browser: import("@playwright/test").Browser): Promise<BrowserContext> =>
    browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("one column, no sideways scroll, no hover lift, and a tap opens the case study", async ({ browser }) => {
    const context = await touch(browser);
    const page = await context.newPage();
    await openProjects(page);
    expect(await page.evaluate(() => matchMedia("(hover: hover)").matches)).toBe(false);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    const lefts = await cards(page).evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
    expect(new Set(lefts).size).toBe(1);

    const card = cards(page).nth(2);
    await card.scrollIntoViewIfNeeded();
    // Let the card finish arriving (MotionEngine) before measuring it.
    await card.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    // Even with a pointer resting on the card there is no hover lift or zoom where hover is unavailable.
    const box = (await card.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(600);
    const m = await motion(card);
    expect(m.ty).toBe(0);
    expect(m.transform).toBe("none");
    expect((await motion(card.locator(".aspect-video img"))).scale).toBe(1);

    const name = (await card.locator("h3").textContent())!;
    const { x, y } = await emptyPoint(card);
    await page.touchscreen.tap(x, y);
    await page.waitForURL(`**/projects/${bySlug(name).slug}`);
    await context.close();
  });
});

test("the category buttons filter the grid and ?category= preselects one", async ({ page }) => {
  await openProjects(page);
  const count = (c: string) => PROJECTS.filter((p) => p.category === c).length;
  for (const category of CATEGORIES) {
    await page.getByRole("button", { name: category, exact: true }).click();
    await expect(cards(page)).toHaveCount(count(category));
    const shown = await cards(page).locator(".uppercase").allTextContents();
    expect(new Set(shown)).toEqual(new Set([category]));
  }
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(cards(page)).toHaveCount(PROJECTS.length);

  const target = CATEGORIES.find((c) => count(c) === 1) ?? CATEGORIES[0];
  await page.goto(`/projects?category=${encodeURIComponent(target)}`);
  await expect(cards(page)).toHaveCount(count(target));
  await expect(page.getByRole("button", { name: target, exact: true })).toHaveClass(/accent-text/);
});

test("the home page shows two featured cards in two columns, one on a phone, nothing overflowing", async ({ page, browser }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const check = async (p: Page, columns: number) => {
    await p.goto("/");
    const section = p.locator("#projects");
    await section.scrollIntoViewIfNeeded();
    await expect(section.locator('article[data-slot="project-card"]')).toHaveCount(2);
    await expect
      .poll(() => section.locator('article[data-slot="project-card"]').evaluateAll((els) => els.every((el) => getComputedStyle(el.parentElement!).opacity === "1")))
      .toBe(true);
    const grid = await section.locator('article[data-slot="project-card"]').first().evaluate((el) => {
      const g = el.parentElement!.parentElement!;
      return getComputedStyle(g).gridTemplateColumns.split(" ").length;
    });
    expect(grid).toBe(columns);
    const rects = await section.locator('article[data-slot="project-card"]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
    expect(new Set(rects).size).toBe(columns === 2 ? 2 : 1);
    const overflow = await section.locator('article[data-slot="project-card"]').evaluateAll((els) =>
      els.flatMap((card) => {
        const right = card.getBoundingClientRect().right;
        return [...card.querySelectorAll("*")]
          .filter((d) => d.getBoundingClientRect().right > right + 1)
          .map((d) => `${d.tagName.toLowerCase()}.${(d as HTMLElement).className} ${Math.round(d.getBoundingClientRect().right - right)}px`);
      }),
    );
    expect(overflow).toEqual([]);
  };
  await check(page, 2);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await context.newPage();
  await check(phone, 1);
  await context.close();
});

for (const theme of ["light", "dark"] as const) {
  test(`axe finds no serious problems in the card grid, with a card hovered and focused (${theme})`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await openProjects(page);
    // (no "networkidle" wait: the dev server keeps a connection open, so it never settles)
    await page.evaluate(() => document.querySelector('article[data-slot="project-card"]')!.parentElement!.parentElement!.setAttribute("data-test-grid", ""));
    const card = cards(page).nth(1);
    await card.scrollIntoViewIfNeeded();
    await card.locator("h3 a").focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await card.hover();
    await page.waitForTimeout(800);

    const results = await new AxeBuilder({ page })
      .include("[data-test-grid]")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const summary = (vs: typeof results.violations) =>
      vs.map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target.join(" ")}`);
    const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    const minor = results.violations.filter((v) => !blocking.includes(v));
    if (minor.length) console.log(`[cards ${theme}] non-blocking:\n  ` + summary(minor).join("\n  "));
    expect(summary(blocking)).toEqual([]);
  });
}

test("no glow or blur filter remains anywhere in the grid", async ({ page }) => {
  await openProjects(page);
  const filters = await page.locator('article[data-slot="project-card"]').first().evaluate((card) => {
    const grid = card.parentElement!.parentElement!;
    return [grid, ...grid.querySelectorAll("*")]
      .map((el) => ({ el: `${el.tagName.toLowerCase()}.${(el as HTMLElement).className?.toString().slice(0, 40)}`, filter: getComputedStyle(el).filter }))
      .filter((e) => e.filter !== "none");
  });
  expect(filters).toEqual([]);
});
