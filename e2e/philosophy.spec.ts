import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { PRINCIPLES } from "../src/data/philosophy";

// The "engineering philosophy" bento (#philosophy): four server-rendered cards, each with a decorative
// picture (stateless, failure, observability, IaC). Guards the structure, the 1/2/6-column layout, the
// pictures' content, the play rules (on view, on pointer enter at most every 5 s, finite, transform and
// opacity only, never under reduced motion), dark-theme contrast and accessibility.

const TITLES = PRINCIPLES.map((p) => p.title);
const BODIES = PRINCIPLES.map((p) => p.body);
const IDS = PRINCIPLES.map((p) => p.id);

const cards = (page: Page) => page.locator('#philosophy article[data-slot="philosophy-card"]');
const panel = (page: Page, id: string) => page.locator(`#philosophy article[data-principle="${id}"] .ph`);

/** Open the home page at a viewport (in its own context) and wait for the four cards. */
const open = async (
  browser: Browser,
  opts: { width?: number; height?: number; theme?: "light" | "dark"; reducedMotion?: "reduce" | "no-preference" } = {},
) => {
  const context = await browser.newContext({
    viewport: { width: opts.width ?? 1280, height: opts.height ?? 900 },
    reducedMotion: opts.reducedMotion ?? "no-preference",
  });
  const page = await context.newPage();
  if (opts.theme) await page.addInitScript((t) => localStorage.setItem("theme", t), opts.theme);
  await page.goto("/");
  await expect(cards(page)).toHaveCount(4);
  return { page, context };
};

/** Bring the section to the top and wait for its one-off arrival (the Reveal wrapper) to finish. */
const scrollIn = async (page: Page) => {
  await page.locator("#philosophy").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await expect.poll(() => page.locator("#philosophy").evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
};

type AnimInfo = { id: string; state: string; iterations: number; props: string[]; name: string; duration: number };

/** Every animation whose target is inside a `.ph` picture. */
const phAnimations = (page: Page): Promise<AnimInfo[]> =>
  page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => a.playState !== "finished") // a finished animation with fill-mode both still lists
      .filter((a) => {
        const t = (a.effect as KeyframeEffect | null)?.target as Element | null | undefined;
        return !!t?.closest?.(".ph");
      })
      .map((a) => {
        const eff = a.effect as KeyframeEffect;
        const t = eff.target as Element;
        const props = new Set<string>();
        for (const kf of eff.getKeyframes()) Object.keys(kf).forEach((k) => props.add(k));
        return {
          id: t.closest("article")?.getAttribute("data-principle") ?? "?",
          state: a.playState,
          iterations: eff.getComputedTiming().iterations as number,
          props: [...props],
          name: (a as CSSAnimation).animationName ?? "",
          duration: Number(eff.getComputedTiming().duration),
        };
      }),
  );

const playStates = (page: Page) =>
  page.locator("#philosophy .ph").evaluateAll((els) => els.map((e) => e.getAttribute("data-play")));

/**
 * The finished picture (what rests when nothing plays, and what the story ends on): the pods are the
 * new ones, the last captions are shown, node-b is back, the trace has replaced the monitoring chart,
 * the command is typed and every chip has lit up.
 */
const expectFinishedPicture = async (page: Page) => {
  const opacities = (sel: string) => page.locator(sel).evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity));
  const visible = "#philosophy .ph-new, #philosophy .ph-cap-in, #philosophy .ph-ok, #philosophy .ph-dim, #philosophy .ph-trace, #philosophy .ph-pop, #philosophy .ph-grow, #philosophy .ph-bar, #philosophy .ph-line, #philosophy .ph-lit";
  const hidden = "#philosophy .ph-old, #philosophy .ph-ring, #philosophy .ph-flow, #philosophy .ph-pkt, #philosophy .ph-cap-out, #philosophy .ph-cap-blink, #philosophy .ph-mon, #philosophy .ph-bad, #philosophy .ph-glow";
  const v = await opacities(visible);
  expect(v.length).toBeGreaterThan(20);
  expect(v.filter((o) => Number(o) < 0.999)).toEqual([]);
  const h = await opacities(hidden);
  expect(h.length).toBeGreaterThan(20);
  expect(h.filter((o) => Number(o) > 0.001)).toEqual([]);
  const rest = (t: string) => t === "none" || t === "matrix(1, 0, 0, 1, 0, 0)";
  const bars = await page.locator("#philosophy .ph-grow, #philosophy .ph-bar, #philosophy .ph-new, #philosophy .ph-line, #philosophy .ph-pop").evaluateAll((els) => els.map((e) => getComputedStyle(e).transform));
  expect(bars.filter((t) => !rest(t))).toEqual([]);
  // The typing cover has slid off the command.
  expect(await page.locator("#philosophy .ph-type").evaluate((e) => getComputedStyle(e).transform)).toBe("matrix(0, 0, 0, 1, 0, 0)");
};

/** Colour maths in the page (canvas resolves any CSS colour syntax, including oklch and color-mix). */
const contrastOf = (page: Page, selector: string, nth = 0, overlay?: string) =>
  page.locator(selector).nth(nth).evaluate((el, ov) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 1;
    const ctx = cv.getContext("2d", { willReadFrequently: true })!;
    const rgba = (c: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "#000";
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    };
    const over = (top: number[], bottom: number[]) => {
      const a = top[3];
      return [0, 1, 2].map((i) => top[i] * a + bottom[i] * (1 - a)).concat([1]);
    };
    const chain: Element[] = [];
    for (let n: Element | null = el; n; n = n.parentElement) chain.unshift(n);
    let backdrop = [255, 255, 255, 1];
    for (const n of chain.slice(0, -1)) backdrop = over(rgba(getComputedStyle(n).backgroundColor), backdrop);
    // The element's own background counts too when it has one (text sits on it).
    backdrop = over(rgba(getComputedStyle(el).backgroundColor), backdrop);
    // A sibling layer painted behind the text (the lit chip background).
    const layer = ov ? el.parentElement?.querySelector(ov) : null;
    if (layer) backdrop = over(rgba(getComputedStyle(layer).backgroundColor), backdrop);
    const fg = over(rgba(getComputedStyle(el).color), backdrop);
    const lum = (c: number[]) => {
      const f = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
    };
    const [hi, lo] = [lum(fg), lum(backdrop)].sort((a, b) => b - a);
    return { ratio: (hi + 0.05) / (lo + 0.05), fg: getComputedStyle(el).color, bg: backdrop.map(Math.round).join(",") };
  }, overlay);

const decode = (s: string) =>
  s.replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&");

test.describe("structure", () => {
  test("heading, four cards in order with the owner's text, decorative pictures, inert cards, no old icons", async ({ browser }) => {
    const { page, context } = await open(browser);
    await expect(page.locator("#philosophy").getByRole("heading", { name: "engineering philosophy" })).toBeVisible();
    expect(await cards(page).locator("h3").allTextContents()).toEqual(TITLES);
    expect(await cards(page).locator("h3 + p").allTextContents()).toEqual(BODIES);
    expect(await cards(page).evaluateAll((els) => els.map((e) => e.getAttribute("data-principle")))).toEqual(IDS);

    // One picture per card, hidden from assistive technology.
    const panels = page.locator("#philosophy article .ph");
    await expect(panels).toHaveCount(4);
    expect(await panels.evaluateAll((els) => els.map((e) => e.getAttribute("aria-hidden")))).toEqual(["true", "true", "true", "true"]);

    // The cards are content, not controls: no links, buttons, tab stops, roles or click handlers' semantics.
    const focusable = await page.locator("#philosophy").evaluate((root) => {
      const sel = 'a, button, input, select, textarea, summary, [tabindex], [contenteditable="true"], [role="button"], [role="link"]';
      return [...root.querySelectorAll(sel)].map((e) => e.outerHTML.slice(0, 80));
    });
    expect(focusable).toEqual([]);
    expect(await cards(page).evaluateAll((els) => els.filter((e) => e.closest("a, button")).length)).toBe(0);
    // Tabbing from the section heading never lands inside the section's cards.
    await page.locator("#philosophy h2").first().evaluate((h) => (h as HTMLElement).scrollIntoView({ block: "center", behavior: "instant" }));
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.locator("#philosophy").evaluate((el) => {
      // Start the focus sequence just before the section.
      const before = document.createElement("span");
      before.tabIndex = -1;
      before.id = "ph-test-anchor";
      el.parentElement!.insertBefore(before, el);
      before.focus();
    });
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest("#philosophy"))).toBe(false);

    // No leftover icon-beside-title markup: outside the pictures the cards have no svg at all.
    expect(await cards(page).evaluateAll((els) => els.map((c) => [...c.querySelectorAll("svg")].filter((s) => !s.closest(".ph")).length))).toEqual([0, 0, 0, 0]);
    await expect(page.locator("#philosophy h3 svg")).toHaveCount(0);
    await expect(page.locator("#philosophy .lucide-shield-alert")).toHaveCount(0);
    await context.close();
  });
});

test.describe("layout", () => {
  const boxes = (page: Page) =>
    cards(page).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));

  const noOverflow = async (page: Page) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const offenders = await cards(page).evaluateAll((els) =>
      els.flatMap((card) => {
        const right = card.getBoundingClientRect().right;
        return [...card.querySelectorAll("*")]
          .filter((d) => d.getBoundingClientRect().right > right + 1)
          .map((d) => `${card.getAttribute("data-principle")}: <${d.tagName.toLowerCase()} class="${(d.getAttribute("class") ?? "").slice(0, 40)}">`);
      }),
    );
    expect(offenders).toEqual([]);
  };

  for (const width of [1280, 1024]) {
    test(`at ${width}px: wide + narrow, then narrow + wide (about 2:1)`, async ({ browser }) => {
      const { page, context } = await open(browser, { width });
      const [c1, c2, c3, c4] = await boxes(page);
      expect(Math.abs(c1.top - c2.top)).toBeLessThanOrEqual(2);
      expect(Math.abs(c3.top - c4.top)).toBeLessThanOrEqual(2);
      expect(c3.top).toBeGreaterThan(c1.bottom - 1);
      // Row 1: wide on the left; row 2: narrow on the left.
      expect(c1.left).toBeLessThan(c2.left);
      expect(c3.left).toBeLessThan(c4.left);
      expect(c1.width / c2.width).toBeGreaterThan(1.8);
      expect(c1.width / c2.width).toBeLessThan(2.2);
      expect(c4.width / c3.width).toBeGreaterThan(1.8);
      expect(c4.width / c3.width).toBeLessThan(2.2);
      // The two rows line up as a bento: both rows span the same overall width.
      expect(Math.abs(c1.left - c3.left)).toBeLessThanOrEqual(2);
      expect(Math.abs(c2.right - c4.right)).toBeLessThanOrEqual(2);
      await noOverflow(page);
      await context.close();
    });
  }

  test("at 1280px: the pictures are 11rem tall", async ({ browser }) => {
    const { page, context } = await open(browser);
    const heights = await page.locator("#philosophy .ph").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    expect(heights.every((h) => Math.abs(h - 176) <= 1)).toBe(true);
    await context.close();
  });

  test("at 768px: first card full width, cards 2 and 3 side by side, last card full width", async ({ browser }) => {
    const { page, context } = await open(browser, { width: 768 });
    const [c1, c2, c3, c4] = await boxes(page);
    expect(Math.abs(c2.top - c3.top)).toBeLessThanOrEqual(2);
    expect(c2.left).toBeLessThan(c3.left);
    expect(Math.abs(c2.width - c3.width)).toBeLessThanOrEqual(2);
    expect(Math.abs(c1.width - (c2.width + c3.width + (c3.left - c2.right)))).toBeLessThanOrEqual(2);
    expect(Math.abs(c1.width - c4.width)).toBeLessThanOrEqual(2);
    expect(Math.abs(c1.left - c4.left)).toBeLessThanOrEqual(2);
    expect(c2.top).toBeGreaterThan(c1.bottom - 1);
    expect(c4.top).toBeGreaterThan(Math.max(c2.bottom, c3.bottom) - 1);
    await noOverflow(page);
    await context.close();
  });

  test("at 390px: one column", async ({ browser }) => {
    const { page, context } = await open(browser, { width: 390, height: 844 });
    const bs = await boxes(page);
    for (let i = 0; i < 4; i++) {
      expect(Math.abs(bs[i].left - bs[0].left)).toBeLessThanOrEqual(1);
      expect(Math.abs(bs[i].width - bs[0].width)).toBeLessThanOrEqual(1);
      if (i > 0) expect(bs[i].top).toBeGreaterThan(bs[i - 1].bottom - 1);
    }
    expect(bs[0].width).toBeGreaterThan(300);
    await noOverflow(page);
    await context.close();
  });
});

test.describe("pictures", () => {
  test("each picture draws its principle", async ({ browser }) => {
    const { page, context } = await open(browser);
    const text = async (id: string) => ((await panel(page, id).textContent()) ?? "").replace(/\s+/g, " ");

    // Stateless: three pods replaced while the state row is untouched.
    const stateless = panel(page, "stateless");
    await expect(stateless.locator(".ph-old")).toHaveCount(3);
    await expect(stateless.locator(".ph-new")).toHaveCount(3);
    await expect(stateless.locator(".ph-ring")).toHaveCount(3);
    await expect(stateless.locator(".ph-flow")).toHaveCount(3);
    const sText = await text("stateless");
    for (const t of ["database", "cache", "object store", "rolling out a new version", "3 pods replaced, state untouched"]) expect(sText).toContain(t);
    expect(sText).not.toContain("replaced any time");
    expect(sText).not.toContain("stays put");

    // Failure: a load balancer, three nodes, packets down each line, node-b goes bad and recovers.
    const failure = panel(page, "failure");
    const fText = await text("failure");
    for (const t of ["load balancer", "node-a", "node-b", "node-c", "3 nodes, balanced", "node-b down, rerouted", "recovered, nobody noticed"]) expect(fText).toContain(t);
    await expect(failure.locator(".ph-pkt")).toHaveCount(15);
    await expect(failure.locator(".ph-ok")).toHaveCount(1);
    await expect(failure.locator(".ph-bad")).toHaveCount(1);
    await expect(failure.locator(".ph-dim")).toHaveCount(2);
    await expect(failure.locator(".ph-cap-blink")).toHaveCount(1);

    // Observability: monitoring (12 bars, an alert) then the trace (four spans, the slow one ringed).
    const obs = panel(page, "observability");
    await expect(obs.locator(".ph-mon .ph-bar")).toHaveCount(12);
    const mon = (await obs.locator(".ph-mon").textContent()) ?? "";
    for (const t of ["monitoring", "alert", "p95 latency is up, but where?"]) expect(mon).toContain(t);
    const trace = (await obs.locator(".ph-trace").textContent()) ?? "";
    for (const t of ["observability", "trace", "slow: db.query", "db.query", "GET /checkout", "auth", "cart"]) expect(trace).toContain(t);
    await expect(obs.locator(".ph-trace span.truncate")).toHaveCount(4);
    await expect(obs.locator(".ph-trace .ph-grow")).toHaveCount(4);
    await expect(obs.locator(".ph-trace .ph-glow")).toHaveCount(1);

    // IaC: the typed command, its output, and the chain in order, apply with a check.
    const iac = panel(page, "iac");
    const iText = await text("iac");
    expect(iText).toContain("$ terraform plan");
    expect(iText).toContain("+ aws_vpc_endpoint.s3");
    expect(iText).toContain("Plan: 1 to add, 0 to change, 0 to destroy.");
    await expect(iac.locator(".ph-type")).toHaveCount(1);
    await expect(iac.locator(".ph-line")).toHaveCount(2);
    expect((await iac.locator("ol li").allTextContents()).map((x) => x.trim())).toEqual(["pull request", "plan", "apply"]);
    await expect(iac.locator(".ph-lit")).toHaveCount(3);
    await expect(iac.locator("ol li").last().locator("svg")).toHaveCount(1);
    await expect(iac.locator(".ph-step")).toHaveCount(0);
    await context.close();
  });

  for (const theme of ["light", "dark"] as const) {
    test(`the terminal block has its own dark background (${theme})`, async ({ browser }) => {
      const { page, context } = await open(browser, { theme, reducedMotion: "reduce" });
      const block = panel(page, "iac").locator("div.font-mono").first();
      const bg = await block.evaluate((el) => getComputedStyle(el).backgroundColor);
      // Expect an opaque dark colour (the --term-bg token), not transparent.
      expect(bg, `terminal block background in ${theme}`).toMatch(/^rgb\(\s*\d+,\s*\d+,\s*\d+\)$/);
      const [r, g, b] = bg.match(/\d+/g)!.map(Number);
      expect(Math.max(r, g, b)).toBeLessThan(40);
      await context.close();
    });
  }

  test("trace labels are not truncated at any width", async ({ browser }) => {
    const { page, context } = await open(browser);
    for (const width of [1280, 1024, 768, 390, 360]) {
      await page.setViewportSize({ width, height: 900 });
      const clipped = await panel(page, "observability")
        .locator("span.truncate")
        .evaluateAll((els) => els.map((e) => ({ t: e.textContent, sw: e.scrollWidth, cw: e.clientWidth })).filter((o) => o.sw > o.cw || o.cw === 0));
      expect(clipped, `width ${width}`).toEqual([]);
    }
    await context.close();
  });

  test("the pictures keep their content inside the card on a phone", async ({ browser }) => {
    const { page, context } = await open(browser, { width: 360, height: 800 });
    const outside = await page.locator("#philosophy .ph").evaluateAll((els) =>
      els.flatMap((ph) => {
        const r = ph.getBoundingClientRect();
        return [...ph.querySelectorAll("*")]
          .filter((d) => {
            const b = d.getBoundingClientRect();
            return b.width > 0 && (b.right > r.right + 1 || b.left < r.left - 1);
          })
          .map((d) => `${ph.closest("article")?.getAttribute("data-principle")}: ${(d.textContent ?? "").slice(0, 24) || d.tagName}`);
      }),
    );
    expect(outside).toEqual([]);
    await context.close();
  });
});

test.describe("playing", () => {
  test("plays when scrolled into view, once, with transform and opacity only, then rests on the finished picture", async ({ browser }) => {
    const { page, context } = await open(browser, { height: 1300 });
    const sectionTop = await page.locator("#philosophy").evaluate((el) => el.getBoundingClientRect().top);
    if (sectionTop > 1300) expect(await playStates(page)).toEqual(["false", "false", "false", "false"]);

    expect(await page.locator("#philosophy .ph-trace").evaluate((e) => getComputedStyle(e).opacity)).toBe("1"); // resting = finished

    // Sample the key layers while the stories play (the monitoring to trace swap happens at about 2.5 s).
    await page.evaluate(() => {
      const q = (s: string) => {
        const e = document.querySelector(`#philosophy ${s}`);
        return e ? Number(getComputedStyle(e).opacity) : null;
      };
      const w = window as unknown as { __s: Record<string, number | null>[]; __id: number };
      w.__s = [];
      w.__id = window.setInterval(() => {
        w.__s.push({
          mon: q('[data-principle="observability"] .ph-mon'),
          trace: q('[data-principle="observability"] .ph-trace'),
          sOut: q('[data-principle="stateless"] .ph-cap-out'),
          sIn: q('[data-principle="stateless"] .ph-cap-in'),
          blink: q('[data-principle="failure"] .ph-cap-blink'),
          bad: q('[data-principle="failure"] .ph-bad'),
          dim: q('[data-principle="failure"] .ph-dim'),
        });
      }, 40);
    });

    await scrollIn(page);
    await expect.poll(() => playStates(page)).toEqual(["true", "true", "true", "true"]);
    const startedAt = Date.now();

    // Collect what is running; every card must show running animations at some poll.
    const seen = new Map<string, AnimInfo[]>();
    await expect
      .poll(async () => {
        for (const a of await phAnimations(page)) seen.set(a.id, [...(seen.get(a.id) ?? []), a]);
        return IDS.filter((id) => seen.has(id)).length;
      })
      .toBe(4);
    const all = [...seen.values()].flat();
    expect(all.some((a) => a.state === "running")).toBe(true);
    for (const a of all) {
      expect(a.iterations, `${a.id} ${a.name}`).toBe(1);
      const extra = a.props.filter((p) => !["transform", "opacity", "offset", "easing", "composite", "computedOffset"].includes(p));
      expect(extra, `${a.id} ${a.name}`).toEqual([]);
    }

    // The whole story ends within about 5.5 s of starting; allow slack. Panels stay at data-play true.
    await expect.poll(async () => (await phAnimations(page)).length, { timeout: 12_000 }).toBe(0);
    expect(Date.now() - startedAt).toBeLessThan(8_500);
    expect(await playStates(page)).toEqual(["true", "true", "true", "true"]);
    await expectFinishedPicture(page);

    // The story actually happened: monitoring then trace; old caption then new; node-b went bad, dim, and recovered.
    const s = await page.evaluate(() => {
      const w = window as unknown as { __s: Record<string, number | null>[]; __id: number };
      clearInterval(w.__id);
      return w.__s;
    });
    const idx = (f: (x: Record<string, number | null>) => boolean, from = 0) => s.findIndex((x, i) => i >= from && f(x));
    const m1 = idx((x) => (x.mon ?? 0) > 0.9 && (x.trace ?? 1) < 0.1);
    expect(m1, "monitoring layer shown first, trace hidden").toBeGreaterThanOrEqual(0);
    expect(idx((x) => (x.mon ?? 1) < 0.1 && (x.trace ?? 0) > 0.9, m1), "then the trace replaces it").toBeGreaterThan(m1);
    const c1 = idx((x) => (x.sOut ?? 0) > 0.9 && (x.sIn ?? 1) < 0.1);
    expect(c1, "rolling-out caption first").toBeGreaterThanOrEqual(0);
    expect(idx((x) => (x.sIn ?? 0) > 0.9 && (x.sOut ?? 1) < 0.1, c1), "then the final caption").toBeGreaterThan(c1);
    expect(Math.max(...s.map((x) => x.blink ?? 0))).toBeGreaterThan(0.9);
    expect(Math.max(...s.map((x) => x.bad ?? 0))).toBeGreaterThan(0.9);
    expect(Math.min(...s.map((x) => x.dim ?? 1))).toBeLessThan(0.5);
    await context.close();
  });

  test("a card replays on pointer enter only after five seconds", async ({ browser }) => {
    const { page, context } = await open(browser, { height: 1300 });
    await scrollIn(page);
    await expect.poll(() => playStates(page)).toEqual(["true", "true", "true", "true"]);
    const t0 = Date.now(); // at or after the first play, so waiting 5.5 s from here is more than 5 s after it

    const card = cards(page).first();
    const mark = (id: string) => panel(page, id).evaluate((el) => ((el as HTMLElement & { __seen?: boolean }).__seen = true));
    const marked = (id: string) => panel(page, id).evaluate((el) => !!(el as HTMLElement & { __seen?: boolean }).__seen);
    await mark("stateless");
    await mark("iac");
    const box = (await card.boundingBox())!;
    const inside = { x: box.x + box.width / 2, y: box.y + box.height / 2 };

    // Within five seconds of the last play, entering the card does nothing: the same picture stays mounted.
    await page.mouse.move(2, 2);
    await page.mouse.move(inside.x, inside.y);
    await page.waitForTimeout(400);
    expect(await marked("stateless")).toBe(true);

    // Leave, wait out the five seconds, enter again: the picture is replaced and plays again.
    await page.mouse.move(2, 2);
    const wait = 5_600 - (Date.now() - t0);
    if (wait > 0) await page.waitForTimeout(wait);
    // Let the first play finish so any running animation seen below belongs to the replay.
    await expect.poll(async () => (await phAnimations(page)).length, { timeout: 8_000 }).toBe(0);
    await page.mouse.move(inside.x, inside.y);
    await expect.poll(() => marked("stateless")).toBe(false);
    await expect.poll(async () => (await phAnimations(page)).filter((a) => a.id === "stateless" && a.state === "running").length).toBeGreaterThan(0);
    expect(await panel(page, "stateless").getAttribute("data-play")).toBe("true");
    // Other cards were not touched.
    expect(await marked("iac")).toBe(true);
    // The replay is finite as well.
    await expect.poll(async () => (await phAnimations(page)).length, { timeout: 12_000 }).toBe(0);
    await expectFinishedPicture(page);
    await context.close();
  });

  test.describe("reduced motion", () => {
    test("nothing animates inside the pictures and the finished picture is shown", async ({ browser }) => {
      const { page, context } = await open(browser, { height: 1300, reducedMotion: "reduce" });
      await scrollIn(page);
      await expect.poll(() => playStates(page)).toEqual(["true", "true", "true", "true"]); // they may be marked, but must not move
      await page.waitForTimeout(1_500);
      const running = (await phAnimations(page)).filter((a) => a.name !== "none");
      expect(running).toEqual([]);
      const names = await page
        .locator('#philosophy .ph [class*="ph-"]')
        .evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName));
      expect(names.length).toBeGreaterThan(0);
      expect(names.every((n) => n === "none")).toBe(true);
      await expectFinishedPicture(page);

      // A pointer enter does not start anything either.
      const box = (await cards(page).nth(1).boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(500);
      expect((await phAnimations(page)).filter((a) => a.name !== "none")).toEqual([]);
      await context.close();
    });
  });
});

test.describe("dark theme", () => {
  test("backgrounds change, text and terminal lines stay readable", async ({ browser }) => {
    const light = await open(browser, { theme: "light", reducedMotion: "reduce" });
    const bgOf = (page: Page) =>
      page.evaluate(() => ({
        card: getComputedStyle(document.querySelector('#philosophy article[data-slot="philosophy-card"]')!).backgroundColor,
        panel: getComputedStyle(document.querySelector("#philosophy .ph")!).backgroundColor,
      }));
    await scrollIn(light.page);
    const lightBg = await bgOf(light.page);
    // Read before the page closes (these used to be left pending, racing the close below).
    const lightTerm = await Promise.all([0, 1, 2].map((i) => contrastOf(light.page, "#philosophy .ph div.font-mono > p", i)));
    expect(await light.page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(false);
    await light.context.close();

    const { page, context } = await open(browser, { theme: "dark", reducedMotion: "reduce" });
    expect(await page.evaluate(() => document.documentElement.classList.contains("dark") || document.documentElement.dataset.theme === "dark")).toBe(true);
    await scrollIn(page);
    const darkBg = await bgOf(page);
    expect(darkBg.card).not.toBe(lightBg.card);
    expect(darkBg.panel).not.toBe(lightBg.panel);

    for (let i = 0; i < 4; i++) {
      const t = await contrastOf(page, "#philosophy article h3", i);
      expect(t.ratio, `title ${i} ${t.fg} on ${t.bg}`).toBeGreaterThanOrEqual(4.5);
      const b = await contrastOf(page, "#philosophy article p", i);
      expect(b.ratio, `body ${i} ${b.fg} on ${b.bg}`).toBeGreaterThanOrEqual(4.5);
    }

    // The terminal block: line 0 is --term-muted (decorative prompt), 1 is the accent, 2 the output.
    const term = [0, 1, 2].map((i) => contrastOf(page, "#philosophy .ph div.font-mono > p", i));
    for (const [theme, lines] of [["light", lightTerm], ["dark", term]] as const) {
      const [prompt, add, plan] = await Promise.all(lines);
      expect.soft(prompt.ratio, `[finding] ${theme}: "$ terraform plan" (term-muted ${prompt.fg} on ${prompt.bg})`).toBeGreaterThanOrEqual(4.5);
      expect.soft(add.ratio, `${theme}: "+ aws_vpc_endpoint.s3" (${add.fg} on ${add.bg})`).toBeGreaterThanOrEqual(4.5);
      expect.soft(plan.ratio, `${theme}: "Plan: ..." (${plan.fg} on ${plan.bg})`).toBeGreaterThanOrEqual(4.5);
    }

    // Chips (the lit background sits behind the label) and the picture captions.
    for (let i = 0; i < 3; i++) {
      const c = await contrastOf(page, "#philosophy ol li span.relative", i, ".ph-lit");
      expect(c.ratio, `chip ${i} ${c.fg} on ${c.bg}`).toBeGreaterThanOrEqual(4.5);
    }
    for (const [label, sel] of [
      ["stateless caption", '[data-principle="stateless"] .ph-cap-in'],
      ["failure caption", '[data-principle="failure"] .ph-cap-in'],
      ["slow chip", '[data-principle="observability"] .ph-trace .ph-pop'],
    ] as const) {
      const c = await contrastOf(page, `#philosophy ${sel}`);
      expect.soft(c.ratio, `[finding] dark ${label} ${c.fg} on ${c.bg}`).toBeGreaterThanOrEqual(4.5);
    }
    await context.close();
  });
});

test.describe("accessibility", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`axe finds no serious violations in #philosophy (${theme})`, async ({ browser }) => {
      test.setTimeout(90_000);
      const { page, context } = await open(browser, { theme, reducedMotion: "reduce" });
      await page.waitForLoadState("networkidle");
      await scrollIn(page);
      await page.waitForTimeout(500);
      const results = await new AxeBuilder({ page })
        .include("#philosophy")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const summary = (vs: typeof results.violations) =>
        vs.map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target.join(" ")}`);
      const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      const minor = results.violations.filter((v) => !blocking.includes(v));
      if (minor.length) console.log(`[a11y ${theme} #philosophy] non-blocking:\n  ` + summary(minor).join("\n  "));
      expect(summary(blocking)).toEqual([]);
      await context.close();
    });
  }
});

test("server-rendered: the four cards, titles and bodies are in the HTML", async ({ request }) => {
  const res = await request.get("/");
  expect(res.ok()).toBe(true);
  const html = decode(await res.text());
  for (const t of TITLES) expect(html, t).toContain(t);
  for (const b of BODIES) expect(html, b).toContain(b);
  expect(html.split('data-slot="philosophy-card"').length - 1).toBe(4);
  for (const id of IDS) expect(html).toContain(`data-principle="${id}"`);
  // The pictures are in the markup too, resting (not playing) until the browser says so.
  expect(html.split('data-play="false"').length - 1).toBe(4);
});
