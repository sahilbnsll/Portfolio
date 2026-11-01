import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// "Skills & expertise" (CoreSkillsExpertiseSection): the skill areas as one bordered "logo cloud" grid of
// cells (a "+" where four cells meet, a checkerboard of shading), a dialog per area with a detail panel for
// the selected skill above a grid of every skill (strongest first), and "Trace" buttons in the detail panel
// that hand a graph-node skill to the skill explorer below.

// `level` is optional: a skill without one shows no percentage and no meter, and sorts last.
type Skill = { name: string; level?: number; description: string };
type Category = { name: string; skills: Skill[] };
const CATEGORIES: Category[] = JSON.parse(readFileSync(join(process.cwd(), "src/data/skills.json"), "utf8")).categories;
const NAMES = CATEGORIES.map((c) => c.name);
const TOTAL_SKILLS = CATEGORIES.reduce((n, c) => n + c.skills.length, 0);
/** Strongest first; a skill with no level last. Array.sort is stable, so ties keep data order (as the component does). */
const strongestFirst = (c: Category) => [...c.skills].sort((a, b) => (b.level ?? -1) - (a.level ?? -1));
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const section = (page: Page) => page.locator("#skills-expertise");
const cards = (page: Page) => section(page).locator('button[data-slot="skill-card"]');
const card = (page: Page, name: string) => section(page).getByRole("button", { name: `Show skills: ${name}`, exact: true });
const dialog = (page: Page) => page.getByRole("dialog");
/** The polite live region above the grid: the selected skill. */
const panel = (page: Page) => dialog(page).locator('div[aria-live="polite"]');
const grid = (page: Page) => dialog(page).locator('ul[aria-label="Skills"]');
const cells = (page: Page) => grid(page).locator("li > button");
const cell = (page: Page, name: string) => grid(page).getByRole("button", { name: new RegExp(`^${escapeRe(name)}( \\d+%)?$`) });
const traceButtons = (page: Page) => dialog(page).getByRole("button", { name: /^Trace .+ in the skill graph$/ });
const crumbs = (page: Page) => page.locator('#skill-graph nav[aria-label="Path through skills"] li button');
const trail = (page: Page) => crumbs(page).allTextContents();
const overviewTab = (page: Page) => page.locator("#skill-graph").getByRole("tab", { name: "Overview" });
/** The tiles in a section cell: logo or initials plates, plus the dashed "+N" tile when there are more. */
const cellTiles = (el: Locator) => el.locator('span.mt-auto > span[aria-hidden="true"] > span');

const openHome = async (page: Page, width = 1280, height = 900) => {
  await page.setViewportSize({ width, height });
  await page.goto("/");
  await expect(cards(page)).toHaveCount(CATEGORIES.length);
  await cards(page).first().scrollIntoViewIfNeeded();
};

const openDialog = async (page: Page, name: string) => {
  const trigger = card(page, name);
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page).getByRole("heading", { name, exact: true })).toBeVisible();
  return trigger;
};

/** The graph section's top edge, relative to the viewport (it has a scroll margin, so it is not 0). */
const graphTop = (page: Page) => page.locator("#skill-graph").evaluate((el) => ({ top: el.getBoundingClientRect().top, vh: window.innerHeight }));
const expectGraphInView = async (page: Page) => {
  await expect
    .poll(async () => {
      const { top, vh } = await graphTop(page);
      return top > -5 && top < vh * 0.5;
    }, { timeout: 8_000 })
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
    if (cs.translate && cs.translate !== "none") ty += parseFloat(cs.translate.split(" ")[1] ?? "0") || 0;
    if (cs.scale && cs.scale !== "none") scale *= parseFloat(cs.scale.split(" ")[0]);
    return { ty, scale, transform: cs.transform, translate: cs.translate, scaleProp: cs.scale, rotate: cs.rotate };
  });

/** WCAG contrast ratio of an element's text colour against its composited background. */
const contrast = (loc: Locator) =>
  loc.evaluate((el) => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const rgba = (css: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "#000";
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return { r, g, b, a: a / 255 };
    };
    const over = (top: { r: number; g: number; b: number; a: number }, base: { r: number; g: number; b: number }) => ({
      r: top.r * top.a + base.r * (1 - top.a),
      g: top.g * top.a + base.g * (1 - top.a),
      b: top.b * top.a + base.b * (1 - top.a),
    });
    const layers: { r: number; g: number; b: number; a: number }[] = [];
    for (let n: Element | null = el; n; n = n.parentElement) {
      const bg = rgba(getComputedStyle(n).backgroundColor);
      if (bg.a > 0) layers.push(bg);
    }
    let base = { r: 255, g: 255, b: 255 };
    for (const layer of layers.reverse()) base = over(layer, base);
    const fg = over(rgba(getComputedStyle(el).color), base);
    const lum = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const f = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const [hi, lo] = [lum(fg), lum(base)].sort((a, b) => b - a);
    return (hi + 0.05) / (lo + 0.05);
  });

/** How many `lucide-plus` junction marks under `root` are actually shown (not inside a `display: none` ancestor). */
const visiblePluses = (root: Locator) =>
  root.evaluate((el) => [...el.querySelectorAll("svg.lucide-plus")].filter((s) => s.getClientRects().length > 0).length);

/** Number of grid tracks (columns) of a grid element, from its computed `grid-template-columns`. */
const columnsOf = (loc: Locator) => loc.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length);

test("the grid: nine cells in data order, one bordered rounded grid, each with its count pill, name and preview", async ({ page }) => {
  expect(CATEGORIES).toHaveLength(9);
  expect(NAMES).toContain("Workflow Automation & AI");

  await openHome(page, 1280);
  const labels = await cards(page).evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")));
  expect(labels).toEqual(NAMES.map((n) => `Show skills: ${n}`));

  // One bordered, rounded, shadowed list; each cell is the only button of its list item.
  const ul = section(page).locator("ul").first();
  const frame = await ul.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { border: parseFloat(cs.borderTopWidth), radius: parseFloat(cs.borderTopLeftRadius), shadow: cs.boxShadow, overflow: cs.overflow };
  });
  expect(frame.border).toBeGreaterThan(0);
  expect(frame.radius).toBeGreaterThanOrEqual(8);
  expect(frame.shadow).not.toBe("none");
  expect(frame.overflow).toBe("hidden");
  await expect(ul.locator(":scope > li").filter({ has: page.locator('button[data-slot="skill-card"]') })).toHaveCount(9);
  // The cells themselves are square-edged and at least 15rem tall.
  const squares = await cards(page).evaluateAll((els) =>
    els.map((el) => ({ radius: getComputedStyle(el).borderTopLeftRadius, h: el.getBoundingClientRect().height })),
  );
  for (const s of squares) {
    expect(s.radius).toBe("0px");
    expect(s.h).toBeGreaterThanOrEqual(239);
  }

  for (const c of CATEGORIES) {
    const el = card(page, c.name);
    const top3 = strongestFirst(c).slice(0, 3).map((s) => s.name);
    const more = c.skills.length - 3;
    await expect(el, c.name).toBeVisible();
    const pill = el.getByText(`${c.skills.length} skills`, { exact: true });
    await expect(pill).toBeVisible();
    // The arrow lives inside the count pill; there is no other arrow in the cell.
    await expect(pill.locator('[data-icon="arrow_forward"]')).toHaveCount(1);
    await expect(el.locator('[data-icon="arrow_forward"]')).toHaveCount(1);
    await expect(el.getByText(c.name, { exact: true })).toBeVisible();
    // The preview names the three strongest skills, then "+N" for the rest.
    await expect(el.locator("span.line-clamp-2")).toHaveText(top3.join(", ") + (more > 0 ? ` +${more}` : ""));
  }
});

test("layout: 3 columns from lg (3 rows, 4 junction pluses), 2 from sm (5 rows with one filler, 4 pluses), 1 on phones; no overflow past a cell", async ({ page }) => {
  await openHome(page, 1280);
  const ul = section(page).locator("ul").first();

  const layout = async (p: Page) => {
    const rects = await cards(p).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    const rowCount = new Set(rects.map((r) => Math.round(r.top / 4))).size;
    const colCount = new Set(rects.map((r) => Math.round(r.left))).size;
    // Every descendant (the tile row included) must sit inside its cell's box.
    const overflow = await cards(p).evaluateAll((els) =>
      els.flatMap((c) => {
        const box = c.getBoundingClientRect();
        return [...c.querySelectorAll("*")].flatMap((d) => {
          const r = d.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) return [];
          const out: string[] = [];
          if (r.right > box.right + 1) out.push(`${d.tagName.toLowerCase()} right +${Math.round(r.right - box.right)}px`);
          if (r.bottom > box.bottom + 1) out.push(`${d.tagName.toLowerCase()} bottom +${Math.round(r.bottom - box.bottom)}px`);
          return out.map((m) => `${c.getAttribute("aria-label")}: ${m}`);
        });
      }),
    );
    const noScroll = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    const fillers = await ul.locator(':scope > li[aria-hidden="true"]').evaluateAll((els) => els.filter((el) => el.getClientRects().length > 0).length);
    const pluses = await visiblePluses(ul);
    return { columns: await columnsOf(ul), rects, rowCount, colCount, overflow, noScroll, fillers, pluses };
  };

  // 1280 and 1024 (the narrowest three-column width): 3 x 3, no filler, 4 junction pluses, nothing outside a cell.
  for (const width of [1280, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => columnsOf(ul)).toBe(3);
    const l = await layout(page);
    expect([l.rowCount, l.colCount], `${width}: rows x cols`).toEqual([3, 3]);
    expect(l.fillers, `${width}: fillers`).toBe(0);
    expect(l.pluses, `${width}: junction pluses`).toBe(4);
    expect(l.overflow, `${width}: overflow`).toEqual([]);
    expect(l.noScroll, `${width}: page scrolls sideways`).toBe(true);
  }

  // 768: 2 columns, 5 rows, one empty filler cell finishes the last row, 4 pluses.
  await page.setViewportSize({ width: 768, height: 900 });
  await expect.poll(() => columnsOf(ul)).toBe(2);
  let l = await layout(page);
  expect([l.rowCount, l.colCount]).toEqual([5, 2]);
  expect(l.fillers).toBe(1);
  expect(l.pluses).toBe(4);
  expect(l.overflow).toEqual([]);
  expect(l.noScroll).toBe(true);
  // The filler is an empty, hidden-from-AT cell in the grid's last position, sized like the others.
  const filler = ul.locator(':scope > li[aria-hidden="true"]').first();
  expect((await filler.textContent())?.trim() ?? "").toBe("");
  await expect(filler.locator("button, a, input")).toHaveCount(0);
  const lastCell = (await cards(page).last().boundingBox())!;
  const fBox = (await filler.boundingBox())!;
  expect(Math.abs(fBox.y - lastCell.y)).toBeLessThan(2);
  expect(fBox.x).toBeGreaterThan(lastCell.x);
  expect(Math.abs(fBox.width - lastCell.width)).toBeLessThan(2);

  // 390: a single column, no pluses, no fillers.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => columnsOf(ul)).toBe(1);
  l = await layout(page);
  expect([l.rowCount, l.colCount]).toEqual([9, 1]);
  expect(l.fillers).toBe(0);
  expect(l.pluses).toBe(0);
  expect(l.overflow).toEqual([]);
  expect(l.noScroll).toBe(true);
});

test("the shading is a checkerboard: neighbouring cells (left/right and up/down) differ in background, at every width", async ({ page }) => {
  await openHome(page, 1280);
  const ul = section(page).locator("ul").first();

  const neighbours = () =>
    ul.evaluate((list) => {
      const items = [...list.querySelectorAll(":scope > li")]
        .filter((li) => li.getClientRects().length > 0)
        .map((li) => ({ rect: li.getBoundingClientRect(), bg: getComputedStyle(li).backgroundColor, label: li.querySelector("button")?.getAttribute("aria-label") ?? "(filler)" }));
      const same: string[] = [];
      let pairs = 0;
      for (const a of items) {
        for (const b of items) {
          if (a === b) continue;
          const right = Math.abs(a.rect.top - b.rect.top) < 2 && Math.abs(a.rect.right - b.rect.left) < 3;
          const below = Math.abs(a.rect.left - b.rect.left) < 2 && Math.abs(a.rect.bottom - b.rect.top) < 3;
          if (!right && !below) continue;
          pairs++;
          if (a.bg === b.bg) same.push(`${a.label} / ${b.label}: ${a.bg}`);
        }
      }
      return { pairs, same, colours: new Set(items.map((i) => i.bg)).size };
    });

  for (const [width, columns, minPairs] of [[1280, 3, 12], [1024, 3, 12], [768, 2, 13], [390, 1, 8]] as const) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => columnsOf(ul)).toBe(columns);
    const r = await neighbours();
    expect(r.pairs, `${width}: neighbour pairs found`).toBeGreaterThanOrEqual(minPairs);
    expect(r.same, `${width}: neighbours sharing a background`).toEqual([]);
    expect(r.colours, `${width}: two shades`).toBe(2);
  }
});

test("tiles: each cell shows at most three decorative tiles (logo or initials) plus an optional dashed +N; logos sit fully inside a 40x40 plate", async ({ page }) => {
  await openHome(page);
  let logoTiles = 0;
  let initialsTiles = 0;
  for (const c of CATEGORIES) {
    const el = card(page, c.name);
    await el.scrollIntoViewIfNeeded();
    const tiles = await cellTiles(el).evaluateAll((els) =>
      els.map((t) => ({
        kind: t.querySelector("img") ? "logo" : t.className.includes("border-dashed") ? "more" : "initials",
        text: (t.textContent ?? "").trim(),
      })),
    );
    const n = c.skills.length;
    const regular = tiles.filter((t) => t.kind !== "more");
    const more = tiles.filter((t) => t.kind === "more");
    expect(regular.length, `${c.name}: tiles`).toBe(Math.min(3, n));
    expect(more.length, `${c.name}: +N tile`).toBe(n > 3 ? 1 : 0);
    if (n > 3) expect(more[0].text).toBe(`+${n - 3}`);
    logoTiles += regular.filter((t) => t.kind === "logo").length;
    initialsTiles += regular.filter((t) => t.kind === "initials").length;
    // The whole row is decorative.
    await expect(el.locator('span.mt-auto > span[aria-hidden="true"]')).toHaveCount(1);

    // Every image is decorative (alt=""), lives only in the aria-hidden row, and is the sole content of its plate.
    const imgs = el.locator("img");
    const imgCount = await imgs.count();
    expect(imgCount, `${c.name}: img count equals logo tiles`).toBe(regular.filter((t) => t.kind === "logo").length);
    await expect(el.locator('span[aria-hidden="true"] img')).toHaveCount(imgCount);
    for (const img of await imgs.all()) await expect(img).toHaveAttribute("alt", "");

    // Each logo is inside its 40x40 plate.
    const fits = await el.locator("img").evaluateAll((list) =>
      list.map((i) => {
        const plate = i.parentElement!.getBoundingClientRect();
        const r = i.getBoundingClientRect();
        return {
          plate: [Math.round(plate.width), Math.round(plate.height)],
          inside: r.left >= plate.left - 0.5 && r.right <= plate.right + 0.5 && r.top >= plate.top - 0.5 && r.bottom <= plate.bottom + 0.5,
          fit: getComputedStyle(i).objectFit,
          box: [Math.round(r.width), Math.round(r.height)],
        };
      }),
    );
    for (const f of fits) {
      expect(f.plate, `${c.name}: plate size`).toEqual([40, 40]);
      expect(f.inside, `${c.name}: image box ${f.box} inside its plate`).toBe(true);
      expect(f.fit).toBe("contain");
    }
  }
  expect(logoTiles).toBeGreaterThan(0);
  expect(initialsTiles).toBeGreaterThan(0);

  // MongoDB (256 x 549, tall) is the one that used to overflow its plate: its image must be inside the 40x40 plate.
  const mongoImg = await card(page, "Databases").locator("img").evaluateAll((list) =>
    list
      .filter((i) => /mongo/i.test(decodeURIComponent(i.getAttribute("src") ?? "")))
      .map((i) => {
        const plate = i.parentElement!.getBoundingClientRect();
        const r = i.getBoundingClientRect();
        return {
          plate: [Math.round(plate.width), Math.round(plate.height)],
          box: [Math.round(r.width), Math.round(r.height)],
          dx: [Math.round((r.left - plate.left) * 10) / 10, Math.round((plate.right - r.right) * 10) / 10],
          dy: [Math.round((r.top - plate.top) * 10) / 10, Math.round((plate.bottom - r.bottom) * 10) / 10],
        };
      }),
  );
  expect(mongoImg, "the MongoDB logo is among the Databases tiles").toHaveLength(1);
  expect(mongoImg[0].plate).toEqual([40, 40]);
  expect(mongoImg[0].box[0]).toBeLessThanOrEqual(40);
  expect(mongoImg[0].box[1]).toBeLessThanOrEqual(40);
  expect([...mongoImg[0].dx, ...mongoImg[0].dy].every((d) => d >= -0.5)).toBe(true);
});

test("initials: no two initials tiles in one cell show the same letters (Amazon EKS reads EK, not AE)", async ({ page }) => {
  await openHome(page);
  for (const c of CATEGORIES) {
    const el = card(page, c.name);
    const letters = await cellTiles(el).evaluateAll((els) => els.filter((t) => !t.querySelector("img") && !t.className.includes("border-dashed")).map((t) => (t.textContent ?? "").trim()));
    expect(new Set(letters).size, `${c.name}: initials ${letters.join(", ")}`).toBe(letters.length);
  }
  // Cloud & Infrastructure: AWS, Docker and Amazon EKS are the strongest three; EKS has no logo and shows "EK".
  const cloud = card(page, "Cloud & Infrastructure");
  const texts = await cellTiles(cloud).evaluateAll((els) => els.map((t) => (t.textContent ?? "").trim()));
  expect(texts).toContain("EK");
  expect(texts).not.toContain("AE");
  expect(texts.filter((t) => t === "AE")).toHaveLength(0);
  // The same in its dialog: Amazon EKS (EK) and Amazon ECS (EC) tell apart.
  await openDialog(page, "Cloud & Infrastructure");
  const eks = cell(page, "Amazon EKS");
  const ecs = cell(page, "Amazon ECS");
  await expect(eks.locator("span.ring-1")).toHaveText("EK");
  await expect(ecs.locator("span.ring-1")).toHaveText("EC");
});

test("clicking a cell opens its dialog: header, the strongest skill selected in a detail panel above the grid of every skill strongest first; Esc returns focus to the cell", async ({ page }) => {
  await openHome(page);
  for (const c of [CATEGORIES[0], CATEGORIES[7]]) {
    const trigger = await openDialog(page, c.name);
    const ordered = strongestFirst(c);
    await expect(dialog(page).getByText(`${c.skills.length} skills, strongest first. Pick one for the detail.`, { exact: true })).toBeVisible();
    await expect(dialog(page)).toHaveAccessibleDescription(`${c.skills.length} skills, strongest first. Pick one for the detail.`);
    await expect(dialog(page)).toHaveAccessibleName(c.name);

    // The detail panel comes first, then the grid.
    await expect(panel(page)).toHaveCount(1);
    await expect(grid(page)).toHaveCount(1);
    expect(await panel(page).evaluate((p, g) => !!(p.compareDocumentPosition(g!) & Node.DOCUMENT_POSITION_FOLLOWING), await grid(page).elementHandle())).toBe(true);

    // One button per skill, strongest first, levelless last; the first is pressed and shown in the panel.
    await expect(cells(page)).toHaveCount(c.skills.length);
    const shown = await cells(page).evaluateAll((els) =>
      els.map((el) => ({
        name: el.querySelector("span.font-semibold")?.textContent ?? "",
        percent: el.querySelector("span.font-mono")?.textContent ?? null,
        pressed: el.getAttribute("aria-pressed"),
      })),
    );
    expect(shown.map((s) => s.name)).toEqual(ordered.map((s) => s.name));
    for (const [i, s] of shown.entries()) {
      const skill = ordered[i];
      expect(s.percent, `${s.name} percent`).toBe(skill.level != null ? `${skill.level}%` : null);
      expect(s.pressed, `${s.name} aria-pressed`).toBe(i === 0 ? "true" : "false");
    }

    const first = ordered[0];
    await expect(panel(page).locator("h3")).toHaveText(first.name);
    await expect(panel(page).locator("p")).toHaveText(first.description);
    await expect(panel(page).getByText(`${first.level}%`, { exact: true })).toBeVisible();
    const meter = panel(page).getByRole("meter");
    await expect(meter).toHaveCount(1);
    await expect(meter).toHaveAttribute("aria-label", `${first.name} proficiency`);
    await expect(meter).toHaveAttribute("aria-valuenow", String(first.level));
    await expect(meter).toHaveAttribute("aria-valuemin", "0");
    await expect(meter).toHaveAttribute("aria-valuemax", "100");

    // Only the selected skill's description is on screen, not every description at once.
    for (const other of ordered.slice(1)) await expect(dialog(page).getByText(other.description, { exact: true }), other.name).toHaveCount(0);
    // The visible logo plates are decorative.
    expect(await dialog(page).locator('img:not([alt=""])').count()).toBe(0);
    // Footer actions.
    await expect(dialog(page).getByRole("button", { name: "Close", exact: true }).first()).toBeVisible();
    await expect(dialog(page).getByRole("button", { name: "View in graph" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog(page)).toBeHidden();
    await expect(trigger).toBeFocused();
  }
});

test("selecting another cell updates the detail panel and aria-pressed; a skill with no level shows no percentage or meter", async ({ page }) => {
  await openHome(page);
  const c = CATEGORIES[0];
  const ordered = strongestFirst(c);
  await openDialog(page, c.name);

  const target = ordered[3];
  await cell(page, target.name).click();
  await expect(panel(page).locator("h3")).toHaveText(target.name);
  await expect(panel(page).locator("p")).toHaveText(target.description);
  await expect(panel(page).getByRole("meter")).toHaveAttribute("aria-valuenow", String(target.level));
  await expect(panel(page).getByText(`${target.level}%`, { exact: true })).toBeVisible();
  await expect(cell(page, target.name)).toHaveAttribute("aria-pressed", "true");
  await expect(grid(page).locator('button[aria-pressed="true"]')).toHaveCount(1);
  await expect(cell(page, ordered[0].name)).toHaveAttribute("aria-pressed", "false");
  // The detail changed; the previous description is gone.
  await expect(dialog(page).getByText(ordered[0].description, { exact: true })).toHaveCount(0);

  // Keyboard selection works too (a button): focus another cell and press Enter.
  const next = ordered[5];
  await cell(page, next.name).focus();
  await page.keyboard.press("Enter");
  await expect(panel(page).locator("h3")).toHaveText(next.name);
  await expect(cell(page, next.name)).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();

  // 'Jira Service Management' has no level: no meter, no percentage anywhere for it, no Trace.
  const wf = CATEGORIES.find((k) => k.name === "Workflow Automation & AI")!;
  const jira = wf.skills.find((s) => s.level == null)!;
  expect(jira.name).toBe("Jira Service Management");
  await openDialog(page, wf.name);
  const last = strongestFirst(wf).at(-1)!;
  expect(last.name).toBe(jira.name);
  await expect(cells(page).last()).toContainText(jira.name);
  await expect(cells(page).last().locator("span.font-mono")).toHaveCount(0);
  await expect(cells(page).last()).not.toContainText("%");
  await cell(page, jira.name).click();
  await expect(panel(page).locator("h3")).toHaveText(jira.name);
  await expect(panel(page).locator("p")).toHaveText(jira.description);
  await expect(panel(page).getByRole("meter")).toHaveCount(0);
  await expect(panel(page)).not.toContainText("%");
  await expect(traceButtons(page)).toHaveCount(0);
  await expect(cell(page, jira.name)).toHaveAttribute("aria-pressed", "true");
});

test("keyboard: Tab reaches a cell (inset focus ring), Enter opens it, focus stays trapped in the dialog, Escape closes", async ({ page }) => {
  await openHome(page);
  const target = card(page, CATEGORIES[2].name);
  await target.focus();
  await page.keyboard.press("Shift+Tab");
  await expect(target).not.toBeFocused();
  await page.keyboard.press("Tab");
  await expect(target).toBeFocused();
  // Keyboard focus draws an inset ring (box-shadow), and the cell does not move.
  await expect.poll(() => target.evaluate((el) => getComputedStyle(el).boxShadow)).toContain("inset");
  expect((await motion(target)).ty).toBe(0);
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page)).toContainText(CATEGORIES[2].name);

  // More presses than the dialog has tab stops: focus must keep cycling inside it.
  const stops = await dialog(page).locator("button, [href], [tabindex]:not([tabindex='-1'])").count();
  expect(stops).toBeGreaterThanOrEqual(5); // X, the skill cells, Trace, Close and View in graph
  const seen = new Set<string>();
  for (let i = 0; i < stops * 2 + 2; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const a = document.activeElement as HTMLElement;
      return { inside: !!a.closest('[role="dialog"]'), name: a.getAttribute("aria-label") ?? a.textContent?.trim() ?? a.tagName };
    });
    expect(info.inside, `after Tab ${i + 1} focus is on "${info.name}" outside the dialog`).toBe(true);
    seen.add(info.name);
  }
  expect(seen.size).toBeGreaterThanOrEqual(5);
  // Shift+Tab wraps backwards inside the dialog too.
  await page.keyboard.press("Shift+Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);

  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();
  await expect(target).toBeFocused();
});

test("Trace (in the detail panel) closes the dialog, scrolls to the skill graph and starts the explorer from that skill; unmatched skills have no Trace", async ({ page }) => {
  await openHome(page);
  // The section opens on Overview, so there is no trail until the explorer starts.
  await expect(overviewTab(page)).toHaveAttribute("aria-selected", "true");
  expect(await trail(page)).toEqual([]);

  // Amazon EKS is not a graph node: select it and there is no Trace. Kubernetes and Docker are: Trace appears.
  await openDialog(page, "Cloud & Infrastructure");
  await cell(page, "Amazon EKS").click();
  await expect(panel(page).locator("h3")).toHaveText("Amazon EKS");
  await expect(panel(page).getByRole("button")).toHaveCount(0);
  await expect(traceButtons(page)).toHaveCount(0);
  await cell(page, "Kubernetes").click();
  await expect(panel(page).locator("h3")).toHaveText("Kubernetes");
  await expect(panel(page).getByRole("button", { name: "Trace Kubernetes in the skill graph" })).toHaveCount(1);
  await expect(panel(page).getByRole("button", { name: "Trace Kubernetes in the skill graph" })).toContainText("Trace");
  await cell(page, "Docker").click();
  await expect(panel(page).getByRole("button", { name: "Trace Docker in the skill graph" })).toHaveCount(1);
  // Trace lives only in the panel: the grid cells hold no extra buttons, and only the selected skill shows one.
  await expect(grid(page).getByRole("button", { name: /^Trace / })).toHaveCount(0);
  await expect(traceButtons(page)).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();

  const before = await page.evaluate(() => window.scrollY);
  await openDialog(page, "Infrastructure as Code");
  // Terraform is the strongest skill, so it is already selected when the dialog opens.
  await expect(panel(page).locator("h3")).toHaveText("Terraform");
  await panel(page).getByRole("button", { name: "Trace Terraform in the skill graph" }).click();
  await expect(dialog(page)).toBeHidden();
  await expectGraphInView(page);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(before);

  // The explorer now starts from Terraform: trail [DevOps, Terraform], Terraform is the current (last, disabled) crumb and the heading.
  await expect.poll(() => trail(page)).toEqual(["DevOps", "Terraform"]);
  await expect(crumbs(page).last()).toBeDisabled();
  await expect(page.locator("#skill-graph h3").first()).toHaveText("Terraform");
  // Explore mode is selected.
  await expect(page.locator("#skill-graph").getByRole("tab", { name: "Explore" })).toHaveAttribute("aria-selected", "true");

  // From a skill picked inside the dialog (not the first): Docker.
  await openDialog(page, "Cloud & Infrastructure");
  await cell(page, "Docker").click();
  await panel(page).getByRole("button", { name: "Trace Docker in the skill graph" }).click();
  await expect(dialog(page)).toBeHidden();
  await expect.poll(() => trail(page)).toEqual(["DevOps", "Docker"]);
});

test("Trace buttons exist exactly for the skills that are graph nodes (29 of 42), checked by selecting every cell of every dialog", async ({ page }) => {
  test.setTimeout(120_000);
  await openHome(page);
  let withTrace = 0;
  let total = 0;
  for (const c of CATEGORIES) {
    await openDialog(page, c.name);
    const ordered = strongestFirst(c);
    await expect(cells(page)).toHaveCount(ordered.length);
    for (const [i, s] of ordered.entries()) {
      await cells(page).nth(i).click();
      await expect(cells(page).nth(i)).toHaveAttribute("aria-pressed", "true");
      await expect(panel(page).locator("h3"), `${c.name} #${i}`).toHaveText(s.name);
      await expect(panel(page).locator("p")).toHaveText(s.description);
      const n = await traceButtons(page).count();
      expect(n, `${s.name}: Trace buttons`).toBeLessThanOrEqual(1);
      if (n === 1) await expect(traceButtons(page)).toHaveAttribute("aria-label", `Trace ${s.name} in the skill graph`);
      withTrace += n;
      total++;
    }
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toBeHidden();
  }
  expect(total).toBe(TOTAL_SKILLS);
  expect(TOTAL_SKILLS).toBe(42);
  expect(withTrace).toBe(29);
});

test("the skill-explore event starts the explorer from a node, switching to Explore; an unknown id changes nothing", async ({ page }) => {
  await openHome(page);
  const fire = (detail: unknown) => page.evaluate((d) => window.dispatchEvent(new CustomEvent("skill-explore", { detail: d })), detail);

  await page.waitForTimeout(1_000); // hydration: the listener only exists once the page has hydrated
  await fire("nope");
  await fire(42);
  await page.waitForTimeout(300);
  // Unknown ids change nothing: still on Overview, no trail.
  await expect(overviewTab(page)).toHaveAttribute("aria-selected", "true");
  expect(await trail(page)).toEqual([]);

  await fire("Docker");
  await expect.poll(() => trail(page)).toEqual(["DevOps", "Docker"]);
  await expect(crumbs(page).last()).toBeDisabled();
  await expect(page.locator("#skill-graph h3").first()).toHaveText("Docker");

  // An unknown id after a valid one leaves the trail where it was.
  await fire("nope");
  await page.waitForTimeout(300);
  expect(await trail(page)).toEqual(["DevOps", "Docker"]);

  // From the Graph view the event brings the explorer back to Explore.
  const graphTab = page.locator("#skill-graph").getByRole("tab", { name: "Graph" });
  await graphTab.click();
  await expect(graphTab).toHaveAttribute("aria-selected", "true");
  await fire("Python");
  await expect(page.locator("#skill-graph").getByRole("tab", { name: "Explore" })).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => trail(page)).toEqual(["DevOps", "Python"]);
});

test("'View in graph' closes the dialog and scrolls to the graph without changing the trail; Close just closes", async ({ page }) => {
  await openHome(page);
  // Move the trail somewhere first, to prove it is left alone.
  // (re-fired until it lands: the listener only exists once the page has hydrated)
  await expect
    .poll(async () => {
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("skill-explore", { detail: "Kubernetes" })));
      return trail(page);
    })
    .toEqual(["DevOps", "Kubernetes"]);
  await section(page).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, document.getElementById("skills-expertise")!.getBoundingClientRect().top + window.scrollY - 80));

  await openDialog(page, "Databases");
  const before = await page.evaluate(() => window.scrollY);
  await dialog(page).getByRole("button", { name: "View in graph" }).click();
  await expect(dialog(page)).toBeHidden();
  await expectGraphInView(page);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(before);
  expect(await trail(page)).toEqual(["DevOps", "Kubernetes"]);

  // Close leaves the page where it is.
  await page.evaluate(() => window.scrollTo(0, document.getElementById("skills-expertise")!.getBoundingClientRect().top + window.scrollY - 80));
  await openDialog(page, "Databases");
  const y = await page.evaluate(() => window.scrollY);
  await dialog(page).getByRole("button", { name: "Close", exact: true }).first().click();
  await expect(dialog(page)).toBeHidden();
  await page.waitForTimeout(400);
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThan(4);
  expect(await trail(page)).toEqual(["DevOps", "Kubernetes"]);
});

test("dialog grid: whole rows of cells (fillers included) with 2 columns on a phone and 3 on desktop, and (cols-1)*(rows-1) visible + junction marks", async ({ page }) => {
  test.setTimeout(120_000);
  await openHome(page, 1280);
  for (const [width, height, cols] of [[390, 844, 2], [1280, 900, 3]] as const) {
    await page.setViewportSize({ width, height });
    for (const c of CATEGORIES) {
      await openDialog(page, c.name);
      const n = c.skills.length;
      const rows = Math.ceil(n / cols);
      const label = `${c.name} @${width}`;

      expect(await columnsOf(grid(page)), `${label}: grid tracks`).toBe(cols);
      // Visible cells: the skill buttons plus the empty aria-hidden fillers, in whole rows.
      const info = await grid(page).evaluate((ul) => {
        const items = [...ul.querySelectorAll(":scope > li")].filter((li) => li.getClientRects().length > 0);
        const buttons = items.filter((li) => li.querySelector("button")).length;
        const fillers = items.filter((li) => li.getAttribute("aria-hidden") === "true");
        return {
          visible: items.length,
          buttons,
          fillers: fillers.length,
          fillersEmpty: fillers.every((li) => !li.querySelector("button") && (li.textContent ?? "").trim() === ""),
          rowTops: new Set(items.map((li) => Math.round(li.getBoundingClientRect().top / 4))).size,
          colLefts: new Set(items.map((li) => Math.round(li.getBoundingClientRect().left))).size,
        };
      });
      expect(info.buttons, `${label}: skill cells`).toBe(n);
      expect(info.visible, `${label}: visible cells = cols * rows`).toBe(cols * rows);
      expect(info.fillers, `${label}: fillers`).toBe(cols * rows - n);
      expect(info.fillersEmpty, `${label}: fillers are empty`).toBe(true);
      expect(info.rowTops, `${label}: rows`).toBe(rows);
      expect(info.colLefts, `${label}: columns`).toBe(cols);
      expect(await visiblePluses(grid(page)), `${label}: visible + marks`).toBe((cols - 1) * (rows - 1));

      await page.keyboard.press("Escape");
      await expect(dialog(page)).toBeHidden();
    }
  }
});

test("logos and tiles inside the dialog are decorative, and its detail tile and grid tiles carry the same mark as the skill", async ({ page }) => {
  await openHome(page);
  await openDialog(page, "Databases");
  await expect(dialog(page).locator('img:not([alt=""])')).toHaveCount(0);
  // The panel tile (MongoDB, strongest) and the grid cell's tile both draw a logo.
  await expect(panel(page).locator('img[alt=""]')).toHaveCount(1);
  const plateFits = await dialog(page).locator("img").evaluateAll((list) =>
    list.map((i) => {
      const plate = i.parentElement!.getBoundingClientRect();
      const r = i.getBoundingClientRect();
      return r.left >= plate.left - 0.5 && r.right <= plate.right + 0.5 && r.top >= plate.top - 0.5 && r.bottom <= plate.bottom + 0.5;
    }),
  );
  expect(plateFits.length).toBeGreaterThan(0);
  expect(plateFits.every(Boolean)).toBe(true);
});

test.describe("hover-capable pointer", () => {
  test("a cell tints to its area colour, shows a 2px top bar and rises its tiles 4px (staggered); the cell itself does not move; all settle back", async ({ page }) => {
    await openHome(page);
    expect(await page.evaluate(() => matchMedia("(hover: hover)").matches)).toBe(true);
    const el = card(page, "Cloud & Infrastructure");
    const bar = el.locator(':scope > span[aria-hidden="true"]').first();
    const pill = el.getByText("10 skills", { exact: true });
    const tiles = cellTiles(el);
    await el.scrollIntoViewIfNeeded();
    await page.mouse.move(2, 2);

    const rest = {
      bg: await el.evaluate((n) => getComputedStyle(n).backgroundColor),
      bar: await bar.evaluate((n) => getComputedStyle(n).opacity),
      pillBorder: await pill.evaluate((n) => getComputedStyle(n).borderTopColor),
      top: (await el.boundingBox())!.y,
    };
    expect(rest.bar).toBe("0");
    expect((await motion(el)).ty).toBe(0);
    for (let k = 0; k < 3; k++) expect((await motion(tiles.nth(k))).ty).toBe(0);
    // The bar is 2px tall, and the area colour (Cloud & Infrastructure is blue).
    expect(await bar.evaluate((n) => ({ h: n.getBoundingClientRect().height, bg: getComputedStyle(n).backgroundColor }))).toEqual({ h: 2, bg: "rgb(59, 130, 246)" });
    // Tiles stagger by 40ms each.
    expect(await tiles.evaluateAll((els) => els.slice(0, 3).map((t) => getComputedStyle(t).transitionDelay))).toEqual(["0s", "0.04s", "0.08s"]);

    await el.hover();
    await expect.poll(() => bar.evaluate((n) => getComputedStyle(n).opacity), { timeout: 5_000 }).toBe("1");
    await expect.poll(() => el.evaluate((n) => getComputedStyle(n).backgroundColor)).not.toBe(rest.bg);
    expect(await el.evaluate((n) => getComputedStyle(n).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
    await expect.poll(() => pill.evaluate((n) => getComputedStyle(n).borderTopColor)).not.toBe(rest.pillBorder);
    for (let k = 0; k < 3; k++) {
      await expect.poll(async () => (await motion(tiles.nth(k))).ty, { timeout: 5_000, message: `tile ${k} rises` }).toBeCloseTo(-4, 0);
    }
    // The cell does not lift.
    expect((await motion(el)).ty).toBe(0);
    expect(Math.abs((await el.boundingBox())!.y - rest.top)).toBeLessThan(0.5);
    // The "+N" tile stays put.
    expect((await motion(tiles.nth(3))).ty).toBe(0);

    await page.mouse.move(2, 2);
    await expect.poll(() => bar.evaluate((n) => getComputedStyle(n).opacity), { timeout: 5_000 }).toBe("0");
    for (let k = 0; k < 3; k++) await expect.poll(async () => (await motion(tiles.nth(k))).ty, { timeout: 5_000 }).toBe(0);
    await expect.poll(() => el.evaluate((n) => getComputedStyle(n).backgroundColor)).toBe(rest.bg);
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("hovering a cell neither lifts it nor rises its tiles", async ({ page }) => {
      await openHome(page);
      const el = card(page, "Cloud & Infrastructure");
      const tiles = cellTiles(el);
      await el.scrollIntoViewIfNeeded();
      const rest = await Promise.all([0, 1, 2].map((k) => motion(tiles.nth(k))));
      await el.hover();
      await page.waitForTimeout(900);
      const c = await motion(el);
      expect(c.ty).toBe(0);
      expect(c.scale).toBe(1);
      expect(c.transform).toBe("none");
      expect(["none", "0px"].includes(c.translate) || c.translate === "0px 0px").toBe(true);
      expect(c.scaleProp).toBe("none");
      for (let k = 0; k < 3; k++) {
        const m = await motion(tiles.nth(k));
        expect(m.ty, `tile ${k}`).toBe(0);
        expect(m).toEqual(rest[k]);
      }
    });
  });
});

test.describe("touch", () => {
  const touch = (browser: Browser): Promise<BrowserContext> =>
    browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("no hover effects on a touch device; a tap opens the dialog and it fits the screen", async ({ browser }) => {
    const context = await touch(browser);
    const page = await context.newPage();
    await page.goto("/");
    await expect(cards(page)).toHaveCount(CATEGORIES.length);
    expect(await page.evaluate(() => matchMedia("(hover: hover)").matches)).toBe(false);
    const el = card(page, "Cloud & Infrastructure");
    await el.scrollIntoViewIfNeeded();
    const bar = el.locator(':scope > span[aria-hidden="true"]').first();
    const tiles = cellTiles(el);
    const restBg = await el.evaluate((n) => getComputedStyle(n).backgroundColor);
    const box = (await el.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(700);
    const m = await motion(el);
    expect(m.ty).toBe(0);
    expect(m.transform).toBe("none");
    expect(m.translate === "none" || m.translate === "0px").toBe(true);
    // No tint, no bar, no rising tiles.
    expect(await el.evaluate((n) => getComputedStyle(n).backgroundColor)).toBe(restBg);
    expect(await bar.evaluate((n) => getComputedStyle(n).opacity)).toBe("0");
    for (let k = 0; k < 3; k++) expect((await motion(tiles.nth(k))).ty, `tile ${k}`).toBe(0);

    await el.tap();
    await expect(dialog(page)).toBeVisible();
    await expect(cells(page)).toHaveCount(CATEGORIES[0].skills.length);
    await expect(panel(page).locator("h3")).toHaveText(strongestFirst(CATEGORIES[0])[0].name);
    // On a phone the dialog fits the screen and does not scroll sideways.
    const fits = await dialog(page).evaluate((d) => {
      const r = d.getBoundingClientRect();
      return r.left >= 0 && r.right <= window.innerWidth && d.scrollWidth <= d.clientWidth + 1;
    });
    expect(fits).toBe(true);
    expect(await columnsOf(grid(page))).toBe(2);
    await context.close();
  });
});

test("dark theme: the cell surface differs from light and cell and dialog text keep a 4.5:1 contrast", async ({ browser }) => {
  test.setTimeout(150_000);
  const visit = async (theme: "light" | "dark") => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await context.addInitScript((t) => localStorage.setItem("theme", t), theme);
    const page = await context.newPage();
    await page.goto("/");
    await expect(cards(page)).toHaveCount(CATEGORIES.length);
    await cards(page).first().scrollIntoViewIfNeeded();
    return { context, page };
  };

  const light = await visit("light");
  const dark = await visit("dark");
  await expect(dark.page.locator("html")).toHaveClass(/dark/);
  await expect(light.page.locator("html")).not.toHaveClass(/dark/);

  // The shaded cell's list item (the cell button itself is transparent at rest).
  const surface = (page: Page) => card(page, "Cloud & Infrastructure").evaluate((el) => getComputedStyle(el.parentElement!).backgroundColor);
  const lightBg = await surface(light.page);
  const darkBg = await surface(dark.page);
  expect(darkBg).not.toBe(lightBg);

  for (const [theme, { page }] of [["light", light], ["dark", dark]] as const) {
    for (const c of CATEGORIES) {
      const el = card(page, c.name);
      await el.scrollIntoViewIfNeeded();
      expect(await contrast(el.getByText(c.name, { exact: true })), `${theme} ${c.name} title`).toBeGreaterThanOrEqual(4.5);
      expect(await contrast(el.locator("span.line-clamp-2")), `${theme} ${c.name} preview line`).toBeGreaterThanOrEqual(4.5);
      expect(await contrast(el.getByText(`${c.skills.length} skills`, { exact: true })), `${theme} ${c.name} count`).toBeGreaterThanOrEqual(4.5);
    }
  }

  for (const [theme, { page }] of [["light", light], ["dark", dark]] as const) {
    const d = CATEGORIES[0];
    await openDialog(page, d.name);
    await page.waitForTimeout(500);
    const dlg = dialog(page);
    expect(await contrast(dlg.getByRole("heading", { name: d.name })), `${theme} dialog title`).toBeGreaterThanOrEqual(4.5);
    expect(await contrast(dlg.getByText(`${d.skills.length} skills, strongest first`)), `${theme} dialog description`).toBeGreaterThanOrEqual(4.5);
    expect(await contrast(panel(page).locator("h3")), `${theme} selected name`).toBeGreaterThanOrEqual(4.5);
    expect(await contrast(panel(page).locator("span.font-mono")), `${theme} selected level`).toBeGreaterThanOrEqual(4.5);
    expect(await contrast(panel(page).locator("p")), `${theme} selected description`).toBeGreaterThanOrEqual(4.5);
    expect(await contrast(panel(page).getByRole("button", { name: /^Trace / })), `${theme} Trace button`).toBeGreaterThanOrEqual(4.5);
    // A grid cell's name and percentage, selected and not.
    for (const i of [0, 1]) {
      expect(await contrast(cells(page).nth(i).locator("span.font-semibold")), `${theme} cell ${i} name`).toBeGreaterThanOrEqual(4.5);
      expect(await contrast(cells(page).nth(i).locator("span.font-mono")), `${theme} cell ${i} level`).toBeGreaterThanOrEqual(4.5);
    }
    expect(await contrast(dlg.getByRole("button", { name: "Close", exact: true }).first()), `${theme} Close button`).toBeGreaterThanOrEqual(4.5);
    expect(await contrast(dlg.getByRole("button", { name: "View in graph" })), `${theme} View in graph button`).toBeGreaterThanOrEqual(4.5);
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toBeHidden();
  }
  const darkDialogBg = await (async () => {
    await openDialog(dark.page, CATEGORIES[0].name);
    const bg = await dialog(dark.page).evaluate((el) => getComputedStyle(el).backgroundColor);
    await dark.page.keyboard.press("Escape");
    return bg;
  })();
  expect(darkDialogBg).not.toBe("rgb(255, 255, 255)");

  await light.context.close();
  await dark.context.close();
});

for (const theme of ["light", "dark"] as const) {
  test(`axe finds no serious problems in the cells or an open dialog (${theme})`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await page.emulateMedia({ reducedMotion: "reduce" }); // settle entrance animations instantly
    await openHome(page);
    await page.waitForTimeout(800);

    const summary = (vs: Awaited<ReturnType<AxeBuilder["analyze"]>>["violations"]) =>
      vs.map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes.slice(0, 6).map((n) => n.target.join(" ") + " :: " + (n.any[0]?.message ?? "")).join(" || ")}`);
    const scan = async (label: string, include: string) => {
      const results = await new AxeBuilder({ page })
        .include(include)
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      const minor = results.violations.filter((v) => !blocking.includes(v));
      if (minor.length) console.log(`[skills ${theme} ${label}] non-blocking:\n  ` + summary(minor).join("\n  "));
      expect.soft(summary(blocking), `${label} (${theme})`).toEqual([]);
    };

    await scan("cells", "#skills-expertise");

    await openDialog(page, "Cloud & Infrastructure");
    await page.waitForTimeout(700);
    await scan("dialog", '[role="dialog"]');
    // With a not-traceable skill selected (no Trace button).
    await cell(page, "Amazon EKS").click();
    await scan("dialog (Amazon EKS selected)", '[role="dialog"]');
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toBeHidden();

    // A dialog with a skill that has no level (no meter), and the last (odd) one.
    await openDialog(page, "Workflow Automation & AI");
    await page.waitForTimeout(700);
    await scan("dialog (Workflow Automation & AI)", '[role="dialog"]');
    await cell(page, "Jira Service Management").click();
    await scan("dialog (no level selected)", '[role="dialog"]');
  });
}
