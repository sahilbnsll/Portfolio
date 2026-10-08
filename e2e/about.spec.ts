import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The "why devops?" About section (#about): five server-rendered cards with decorative visuals.
// Guards the layout bugs it was rebuilt to fix: labels clipped at the card's right edge, titles
// that did not line up across a row, pipeline connectors drawn through the node icons, a chart that
// did not fill its frame, text squeezed to ~130px on a phone, and entrance animation baked into
// the markup.

const TITLES = ["Frictionless Deployments", "Boring Infrastructure", "Faster Than Light", "Reliability at Scale", "Operational Excellence"];

/** Open the home page, scroll the section in and wait for its one-off arrival to finish. */
const openAbout = async (page: Page) => {
  await page.goto("/");
  await page.locator("#about").scrollIntoViewIfNeeded();
  await page.locator("#about").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await expect.poll(() => page.locator("#about").evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await expect(cards(page)).toHaveCount(5);
};
const cards = (page: Page) => page.locator('#about article[data-slot="about-card"]');
const rects = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));

/** Group cards into visual rows (by top edge) and return, per row, the card lefts. */
const rows = async (page: Page) => {
  const boxes = await rects(page, '#about article[data-slot="about-card"]');
  const byTop = new Map<number, DOMRect[]>();
  for (const b of boxes) {
    const key = [...byTop.keys()].find((k) => Math.abs(k - b.top) <= 2) ?? b.top;
    byTop.set(key, [...(byTop.get(key) ?? []), b]);
  }
  return [...byTop.values()].map((row) => row.map((b) => ({ left: Math.round(b.left), width: Math.round(b.width), top: Math.round(b.top) })));
};

test.describe("structure", () => {
  test("five cards, the right titles in order, a section heading, no template leftovers", async ({ page }) => {
    await openAbout(page);
    await expect(page.locator("#about").getByRole("heading", { name: "why devops?" })).toBeVisible();
    expect(await cards(page).locator("h3").allTextContents()).toEqual(TITLES);
    const text = (await page.locator("#about").innerText()).toLowerCase();
    expect(text).not.toContain("download");
    expect(text).not.toContain("fingerprint");
    expect(await page.locator("#about").evaluate((el) => el.innerHTML.toLowerCase().includes("fingerprint"))).toBe(false);
  });

  test("every visual is decorative (aria-hidden)", async ({ page }) => {
    await openAbout(page);
    const result = await cards(page).evaluateAll((els) =>
      els.map((card) => {
        const zone = card.firstElementChild as HTMLElement;
        return {
          visuals: zone.children.length,
          allHidden: [...zone.children].every((c) => c.getAttribute("aria-hidden") === "true"),
          // Nothing inside the picture zone is reachable by assistive technology.
          exposed: [...zone.querySelectorAll("svg, img, span, li")].filter((n) => !n.closest('[aria-hidden="true"]')).length,
        };
      }),
    );
    for (const r of result) {
      expect(r.visuals).toBeGreaterThan(0);
      expect(r.allHidden).toBe(true);
      expect(r.exposed).toBe(0);
    }
  });

  for (const width of [1280, 1024, 768, 390]) {
    test(`nothing overflows its card horizontally at ${width}px`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      const page = await context.newPage();
      await openAbout(page);
      const offenders = await cards(page).evaluateAll((els) =>
        els.flatMap((card) => {
          const c = card.getBoundingClientRect();
          const title = card.querySelector("h3")?.textContent ?? "?";
          return [...card.querySelectorAll("*")].flatMap((n) => {
            const r = n.getBoundingClientRect();
            if (r.width === 0 && r.height === 0) return [];
            return r.right > c.right + 1 || r.left < c.left - 1
              ? [`${title}: <${n.tagName.toLowerCase()} ${String(n.getAttribute("class") ?? "").slice(0, 40)}> ${Math.round(r.left)}..${Math.round(r.right)} vs card ${Math.round(c.left)}..${Math.round(c.right)}`]
              : [];
          });
        }),
      );
      expect(offenders).toEqual([]);
      // The cards do not push the page sideways either.
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await context.close();
    });
  }
});

test.describe("layout", () => {
  test("at 1280px the rows are 3 + 2 and titles line up across each row", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await openAbout(page);

    const layout = await rows(page);
    expect(layout.map((r) => r.length)).toEqual([3, 2]);
    // Columns are distinct and ordered left to right.
    for (const row of layout) expect(row.map((c) => c.left)).toEqual([...row.map((c) => c.left)].sort((a, b) => a - b));

    const tops = await cards(page).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    const titleTops = await cards(page).evaluateAll((els) => els.map((e) => e.querySelector("h3")!.getBoundingClientRect().top));
    for (const [from, to] of [[0, 3], [3, 5]] as const) {
      expect(new Set(tops.slice(from, to)).size).toBe(1);
      const row = titleTops.slice(from, to);
      expect(Math.max(...row) - Math.min(...row)).toBeLessThanOrEqual(1);
    }
    // The picture zones are the fixed 8rem.
    const zones = await cards(page).evaluateAll((els) => els.map((e) => (e.firstElementChild as HTMLElement).getBoundingClientRect().height));
    const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
    for (const h of zones) expect(Math.abs(h - 8 * rem)).toBeLessThanOrEqual(1);
    await context.close();
  });

  test("on a phone everything is one column and the text is not squeezed", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await openAbout(page);

    const layout = await rows(page);
    expect(layout.map((r) => r.length)).toEqual([1, 1, 1, 1, 1]);
    expect(new Set(layout.map((r) => r[0].left)).size).toBe(1);
    expect(new Set(layout.map((r) => r[0].width)).size).toBe(1);

    const textWidths = await cards(page).evaluateAll((els) => els.map((e) => e.querySelector("p")!.getBoundingClientRect().width));
    for (const w of textWidths) expect(w).toBeGreaterThanOrEqual(250);
    await context.close();
  });
});

test.describe("visuals", () => {
  test("pipeline labels sit inside the card and the connectors never touch a node", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await openAbout(page);
    const card = cards(page).nth(4);

    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await card.scrollIntoViewIfNeeded();
      const result = await card.evaluate((root) => {
        const c = root.getBoundingClientRect();
        // Measure the text itself (a Range), so a word spilling out of its box still counts.
        const labels = ["Git commit", "CI & security gate", "Zero-downtime rollout"].map((label) => {
          const span = [...root.querySelectorAll("ol li > span")].find((s) => s.textContent === label);
          if (!span) return { label, found: false, inside: false };
          const range = document.createRange();
          range.selectNodeContents(span);
          const r = range.getBoundingClientRect();
          return { label, found: true, inside: r.left >= c.left - 1 && r.right <= c.right + 1 && r.top >= c.top - 1 && r.bottom <= c.bottom + 1 };
        });
        const nodes = [...root.querySelectorAll("ol > li > span.rounded-full")].map((n) => n.getBoundingClientRect());
        const connectors = [...root.querySelectorAll("ol span.h-px")].map((n) => n.getBoundingClientRect());
        const hits: string[] = [];
        connectors.forEach((a, i) =>
          nodes.forEach((b, j) => {
            const overlaps = a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
            if (overlaps) hits.push(`connector ${i} overlaps node ${j}`);
          }),
        );
        return { labels, nodes: nodes.length, connectors: connectors.length, hits };
      });
      expect(result.labels, `labels at ${width}px`).toEqual([
        { label: "Git commit", found: true, inside: true },
        { label: "CI & security gate", found: true, inside: true },
        { label: "Zero-downtime rollout", found: true, inside: true },
      ]);
      expect(result.nodes).toBe(3);
      expect(result.connectors).toBe(2);
      expect(result.hits, `connectors at ${width}px`).toEqual([]);
    }
    await context.close();
  });

  test("the traffic chart fills its framed panel with no blank strip", async ({ page }) => {
    await openAbout(page);
    const m = await cards(page).nth(3).evaluate((card) => {
      const svg = card.querySelector("svg")!;
      const panel = svg.parentElement!;
      const p = panel.getBoundingClientRect();
      const s = svg.getBoundingClientRect();
      const cs = getComputedStyle(panel);
      const bl = parseFloat(cs.borderLeftWidth);
      const br = parseFloat(cs.borderRightWidth);
      const bb = parseFloat(cs.borderBottomWidth);
      return { svgWidth: s.width, contentWidth: p.width - bl - br, svgBottom: s.bottom, panelBottom: p.bottom - bb, panelClass: panel.className };
    });
    expect(m.panelClass).toContain("rounded-lg");
    expect(Math.abs(m.svgWidth - m.contentWidth)).toBeLessThanOrEqual(2);
    expect(Math.abs(m.svgBottom - m.panelBottom)).toBeLessThanOrEqual(2);
  });

  test("the uptime figure and label lie inside the gauge circle", async ({ page }) => {
    await openAbout(page);
    const m = await cards(page).nth(0).evaluate((card) => {
      const circle = card.querySelector("svg circle")!.getBoundingClientRect();
      const inside = (text: string) => {
        const span = [...card.querySelectorAll("span")].find((s) => s.textContent?.replace(/\s+/g, "") === text.replace(/\s+/g, ""));
        if (!span) return null;
        const range = document.createRange();
        range.selectNodeContents(span);
        const r = range.getBoundingClientRect();
        return r.left >= circle.left - 0.5 && r.right <= circle.right + 0.5 && r.top >= circle.top - 0.5 && r.bottom <= circle.bottom + 0.5;
      };
      return { figure: inside("99.99%"), label: inside("ingress uptime") };
    });
    expect(m.figure).toBe(true);
    expect(m.label).toBe(true);
  });
});

test.describe("server rendering", () => {
  test("the titles and the uptime figure are in the HTML, and the section is not hidden inline", async ({ request }) => {
    const html = await (await request.get("/")).text();
    for (const title of TITLES) expect(html).toContain(title);
    expect(html).toContain("99.99%");
    expect(html).toContain('data-slot="about-card"');
    // The section's own root (the one AboutMe renders) carries no inline opacity. The `Reveal`
    // wrapper the home page puts around it is the single, shared arrival and is not the card grid.
    const root = html.match(/<section class="relative flex scroll-mt-28[^>]*>/)?.[0] ?? "";
    expect(root).not.toBe("");
    expect(root).not.toMatch(/style=/);
    // Only the Reveal wrapper's own opening tag may be hidden until it scrolls in: nothing inside
    // the section (cards, visuals, header) is hidden or offset by an inline animation style.
    const aboutHtml = html.slice(html.indexOf('id="about"'), html.indexOf('id="experience"'));
    const inner = aboutHtml.replace(/^[^>]*>/, "");
    expect(/style="[^"]*opacity:\s*0(?![.\d])/.test(inner)).toBe(false);
    expect(/style="[^"]*transform/.test(inner)).toBe(false);
  });

  test("with JavaScript off the cards are still all there", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/");
    expect(await cards(page).locator("h3").allTextContents()).toEqual(TITLES);
    await expect(cards(page).first()).toContainText("99.99%");
    await context.close();
  });
});

/** Effective text and background colour of an element as 0..255 rgb, background composited up the tree. */
const contrastOf = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const parse = (css: string): [number, number, number, number] => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "#000";
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: number[], bottom: number[]) => {
      const a = top[3];
      return [0, 1, 2].map((i) => top[i] * a + bottom[i] * (1 - a));
    };
    // Canvas (page) backdrop: the body or html colour, else white.
    const chain: Element[] = [];
    for (let n: Element | null = el; n; n = n.parentElement) chain.unshift(n);
    let bg = [255, 255, 255];
    for (const n of chain) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c[3] > 0) bg = over(c, bg);
    }
    const fgRaw = parse(getComputedStyle(el).color);
    const fg = over(fgRaw, bg);
    const lum = (c: number[]) => {
      const [r, g, b] = c.map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
    return { ratio: (hi + 0.05) / (lo + 0.05), fg, bg };
  });

for (const theme of ["light", "dark"] as const) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    });

    test("card text has AA contrast", async ({ page }) => {
      await openAbout(page);
      await expect(page.locator("html")).toHaveClass(theme === "dark" ? /dark/ : /^((?!dark).)*$/);
      for (const selector of ['#about article[data-slot="about-card"] p', '#about article[data-slot="about-card"] h3']) {
        const { ratio, fg, bg } = await contrastOf(page, selector);
        expect(ratio, `${selector} fg ${fg.map(Math.round)} on bg ${bg.map(Math.round)}`).toBeGreaterThanOrEqual(4.5);
      }
    });

    test("axe finds no serious or critical violations in #about", async ({ page }) => {
      test.setTimeout(90_000);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await openAbout(page);
      await page.waitForTimeout(500);
      const results = await new AxeBuilder({ page })
        .include("#about")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      const summary = (vs: typeof results.violations) =>
        vs.map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target.join(" ")}`);
      const minor = results.violations.filter((v) => !blocking.includes(v));
      if (minor.length) console.log(`[about a11y ${theme}] non-blocking:\n  ` + summary(minor).join("\n  "));
      expect(summary(blocking)).toEqual([]);
    });
  });
}

test.describe("motion", () => {
  const running = (page: Page) =>
    page.evaluate(() => {
      const about = document.getElementById("about")!;
      return document
        .getAnimations()
        .filter((a) => {
          const t = (a.effect as KeyframeEffect | null)?.target;
          return t instanceof Element && about.contains(t) && a.playState === "running";
        })
        .map((a) => `${(a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty ?? a.constructor.name} on <${((a.effect as KeyframeEffect).target as Element).tagName.toLowerCase()}>`);
    });

  test("the section is static: no animation is running once it has arrived", async ({ page }) => {
    await openAbout(page);
    await expect.poll(() => running(page)).toEqual([]);
    // Nor does it start one later on its own.
    await page.waitForTimeout(600);
    expect(await running(page)).toEqual([]);
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("nothing in the section is animating", async ({ page }) => {
      await openAbout(page);
      await expect.poll(() => running(page)).toEqual([]);
      await page.waitForTimeout(600);
      expect(await running(page)).toEqual([]);
      // The cards' own CSS animations are none.
      const names = await page.locator("#about *").evaluateAll((els) => [...new Set(els.map((e) => getComputedStyle(e).animationName))]);
      expect(names).toEqual(["none"]);
    });
  });
});
