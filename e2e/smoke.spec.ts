import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Every page loads, has one h1, logs no errors and never scrolls sideways; the SEO files answer;
// and the interactive pieces added in the December 2026 round work.

const PAGES = [
  "/",
  "/projects",
  "/projects/merchant-platform",
  "/projects/astha-portfolio",
  "/blog",
  "/blog/from-clickops-to-terraform",
  "/resume",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/cookies",
  "/aws-savings",
  "/incidents",
  "/status",
];

// Skip the opening splash: it only delays the page.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      sessionStorage.setItem("eh-splash", "1");
    } catch {
      /* storage blocked */
    }
  });
});

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    // Vercel serves its analytics scripts only on Vercel; a local server answers 404 for them
    if (m.type() === "error" && !`${m.text()} ${m.location().url}`.includes("/_vercel/")) errors.push(m.text());
  });
  return errors;
}

for (const path of PAGES) {
  test(`${path} loads cleanly`, async ({ page }) => {
    const errors = collectErrors(page);
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https:\/\/www\.sahilbansal\.net/);
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test.describe("phone width", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  for (const path of ["/", "/projects/merchant-platform", "/blog/from-clickops-to-terraform", "/about"]) {
    test(`${path} never scrolls sideways`, async ({ page }) => {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test("SEO files answer", async ({ request }) => {
  for (const [path, type] of [
    ["/sitemap.xml", /xml/],
    ["/robots.txt", /text\/plain/],
    ["/feed.xml", /xml/],
    ["/llms.txt", /text\/plain/],
    ["/llms-full.txt", /text\/plain/],
    ["/manifest.webmanifest", /json/],
    ["/resume.pdf", /pdf/],
    ["/opengraph-image", /image\/png/],
  ] as const) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"], path).toMatch(type);
  }
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/projects/astha-portfolio");
  const llms = await (await request.get("/llms.txt")).text();
  expect(llms).toContain("## Case studies");
  expect(llms).not.toContain("undefined");
  const full = await (await request.get("/llms-full.txt")).text();
  expect(full).toContain("Problem:");
  expect(full).not.toContain("undefined");
  // nothing private in the plain-text guides
  for (const text of [llms, full]) expect(text).not.toMatch(/\+91|8949|salary/i);
});

test("the services link preselects the contact topic", async ({ page }) => {
  await page.goto("/contact?topic=Contract%20or%20freelance");
  await expect(page.getByRole("radio", { name: "Contract or freelance" })).toBeChecked();
});

test("the request walkthrough moves with the arrow keys", async ({ page }) => {
  await page.goto("/projects/merchant-platform");
  const tabs = page.getByRole("tab");
  await tabs.first().click();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("Dual Load Balancer");
});

test("a broken test stops the deploy in the pipeline simulator", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects/merchant-platform");
  await page.getByLabel("Break a test").check();
  await page.getByRole("button", { name: "Ship a change" }).click();
  await expect(page.getByText("Blocked at the integration suite")).toBeVisible();
});

test("share links copy the page address", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/blog/from-clickops-to-terraform");
  const share = page.getByRole("group", { name: "Share this article" });
  await share.getByRole("button", { name: "Copy link" }).click();
  await expect(share.getByRole("button", { name: "Copied" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe("https://www.sahilbansal.net/blog/from-clickops-to-terraform");
});

for (const path of PAGES) {
  test(`${path} has no serious accessibility violations`, async ({ page }) => {
    // Check the page at rest: entrance animations fade text in, and mid-fade colours are not real.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await page.waitForTimeout(1500);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} (${n.any[0]?.message ?? ""})`).join("; ")}`)).toEqual([]);
  });
}
