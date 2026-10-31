import { expect, test } from "@playwright/test";

// Phase 4: server-rendered content, per-page share cards, structured data, shared dialog.

test("project cards are in the server HTML (home and /projects)", async ({ request }) => {
  const home = await (await request.get("/")).text();
  // Section titles are split into one element per word for their entrance; the text reads the same.
  expect(home.replace(/<[^>]+>/g, "")).toContain("featured projects");
  expect(home).toContain("LumaCV");
  const all = await (await request.get("/projects")).text();
  expect(all).toContain("Claude Superpack");
  // Cards carry only card fields; case-study detail stays on the case-study page.
  expect(all).not.toContain("architectureMermaid");
});

test("a case study has TechArticle JSON-LD and its own share card", async ({ page, request }) => {
  await page.goto("/projects/lumacv");
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  const article = ld.map((t) => JSON.parse(t)).find((d) => d["@type"] === "TechArticle");
  expect(article).toMatchObject({ headline: expect.any(String), author: { name: "Sahil Bansal" } });

  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(og).toMatch(/\/projects\/lumacv\/opengraph-image/);
  const image = await request.get(new URL(og!).pathname + (new URL(og!).search || ""));
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toContain("image/png");
});

test("an article has its own share card", async ({ page }) => {
  await page.goto("/blog");
  const href = await page.locator('a[href^="/blog/"]').first().getAttribute("href");
  await page.goto(href!);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/blog\/[^/]+\/opengraph-image/);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", /twitter-image/);
});

test("pages carry the job title, their own canonical URL and share card, and the Person data", async ({ request }) => {
  const home = await (await request.get("/")).text();
  expect(home).toContain("<title>Sahil Bansal | DevOps, Cloud &amp; Infrastructure Engineer</title>");
  const graph = [...home.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)]
    .map((m) => JSON.parse(m[1]))
    .find((d) => d["@graph"]);
  expect(graph["@graph"].find((n: { "@type": string }) => n["@type"] === "Person")).toMatchObject({
    jobTitle: "DevOps, Cloud & Infrastructure Engineer",
    email: "mailto:connect@sahilbansal.net",
  });

  for (const path of ["/projects", "/blog", "/resume", "/contact", "/privacy"]) {
    const html = await (await request.get(path)).text();
    expect(html).toMatch(/<title>[^<]+\| Sahil Bansal<\/title>|<title>Sahil Bansal [^<]+<\/title>/);
    expect(html).toContain(`<link rel="canonical" href="https://www.sahilbansal.net${path}"/>`);
    expect(html).toMatch(new RegExp(`<meta property="og:image" content="[^"]*${path}/opengraph-image`));
  }

  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.status()).toBe(200);
  expect((await manifest.json()).name).toContain("DevOps, Cloud & Infrastructure Engineer");
});

test("visitor stats use the shared dialog: focus moves in, Escape closes, focus returns", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "View visitor stats" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Visitor stats" });
  await expect(dialog).toBeVisible();
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});
