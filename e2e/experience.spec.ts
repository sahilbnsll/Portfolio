import { expect, test, type Page } from "@playwright/test";

/** The experience card on the home page. */
async function openExperience(page: Page) {
  await page.goto("/");
  const tabs = page.getByRole("tablist", { name: "Experience type" });
  await tabs.scrollIntoViewIfNeeded();
  return { tabs, panel: page.locator("#experience-panel-work, #experience-panel-education") };
}

test.describe("Experience timeline", () => {
  test("shows every role with dates, duration and only first highlight expanded", async ({ page }) => {
    const { tabs, panel } = await openExperience(page);

    await expect(tabs.getByRole("tab", { name: /Work/ })).toHaveAttribute("aria-selected", "true");
    const entries = panel.locator("ol > li");
    await expect(entries).toHaveCount(5);

    // Newest role first, with a computed duration chip.
    await expect(entries.first()).toContainText("Buyogo AG");
    await expect(entries.first()).toContainText("Jun 2024 – Jun 2026");
    await expect(entries.first()).toContainText("2 yrs 1 mo");

    // The first role starts open, the others collapsed.
    const toggles = panel.getByRole("button", { name: /more highlight|Show less/ });
    await expect(toggles.first()).toHaveAttribute("aria-expanded", "true");
    await expect(toggles.nth(1)).toHaveAttribute("aria-expanded", "false");
  });

  test("expands and collapses a role's highlights", async ({ page }) => {
    const { panel } = await openExperience(page);
    const second = panel.locator("ol > li").nth(1);
    const toggle = second.getByRole("button", { name: /more highlight/ });

    await toggle.click();
    await expect(second.getByRole("button", { name: "Show less" })).toHaveAttribute("aria-expanded", "true");
    await expect(second.locator("[data-slot=collapsible-panel][data-state=open] li").first()).toBeVisible();

    await second.getByRole("button", { name: "Show less" }).click();
    await expect(second.getByRole("button", { name: /more highlight/ })).toHaveAttribute("aria-expanded", "false");
    // Closed means gone: out of the tab order and the accessibility tree once the close ends.
    await expect(second.locator("[data-slot=collapsible-panel]")).toBeHidden();
  });

  test("tech badges are only tools the role's own text names", async ({ page }) => {
    const { panel } = await openExperience(page);
    const entries = panel.locator("ol > li");
    for (let i = 0; i < (await entries.count()); i++) {
      const entry = entries.nth(i);
      const text = (await entry.textContent()) ?? "";
      const badges = await entry.getByRole("list", { name: "Technologies" }).locator("li").allTextContents();
      const body = text.replace(badges.join(""), "");
      for (const badge of badges) {
        const spelled = badge === "Kubernetes" ? /Kubernetes|EKS/ : badge === "React" ? /React/ : badge;
        expect(body, `badge "${badge}" in entry ${i}`).toMatch(spelled);
      }
    }
  });

  test("switches to Education by click and by keyboard", async ({ page }) => {
    const { tabs } = await openExperience(page);

    await tabs.getByRole("tab", { name: /Education/ }).click();
    const edu = page.locator("#experience-panel-education");
    await expect(edu.locator("ol > li")).toHaveCount(1);
    await expect(edu).toContainText("University of Petroleum and Energy Studies");
    await expect(edu).toContainText("4 yrs");

    // Arrow keys move between segments, like Reactive Resume's tabs.
    await tabs.getByRole("tab", { name: /Education/ }).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(tabs.getByRole("tab", { name: /Work/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#experience-panel-work ol > li")).toHaveCount(5);
  });
});

test.describe("Architecture walkthrough", () => {
  test("steps through stops with the buttons and switches tours", async ({ page }) => {
    await page.goto("/");
    const section = page.locator("#architecture");
    await section.scrollIntoViewIfNeeded();

    await expect(section.getByText("Step 1 of 6")).toBeVisible();
    await section.getByRole("button", { name: "Next step" }).click();
    await section.getByRole("button", { name: "Next step" }).click();
    await expect(section.getByText("Step 3 of 6")).toBeVisible();
    await expect(section.locator("article h3")).toHaveText("EKS Cluster");

    await section.getByRole("button", { name: "View config" }).click();
    await expect(section.locator("#walkthrough-code pre")).toBeVisible();

    await section.getByRole("tab", { name: /Delivery pipeline/ }).click();
    await expect(section.getByText("Step 1 of 6")).toBeVisible();
    await expect(section.locator("article h3")).toHaveText("PR & Merge");
  });
});

test("home page loads without console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#experience").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  // Third-party map tiles can warn about missing sprite images; those are not app errors.
  expect(errors.filter((e) => !/maplibre|sprite|tiles\.openfreemap/i.test(e))).toEqual([]);
});

test.describe("Home page flow", () => {
  test("sections appear in the intended order, each with a heading and a unique id", async ({ page }) => {
    await page.goto("/");
    const order = await page.evaluate(() =>
      Array.from(document.querySelectorAll("main [id]"), (e) => e.id).filter((id) =>
        ["top", "stack", "about", "experience", "projects", "architecture", "skills", "graph", "testimonials", "certifications", "github", "posts", "philosophy", "terminal"].includes(id),
      ),
    );
    // GitHub activity only renders when the contribution calendar could be fetched.
    const expected = ["top", "stack", "about", "experience", "projects", "architecture", "skills", "graph", "testimonials", "certifications", "github", "posts", "philosophy", "terminal"].filter(
      (id) => id !== "github" || order.includes("github"),
    );
    expect(order).toEqual(expected);

    const dupes = await page.evaluate(() => {
      const seen = new Map<string, number>();
      document.querySelectorAll("[id]").forEach((e) => seen.set(e.id, (seen.get(e.id) ?? 0) + 1));
      return [...seen].filter(([, n]) => n > 1).map(([id]) => id);
    });
    expect(dupes).toEqual([]);

    // The hero and the core-stack strip under it have no section heading by design.
    for (const id of expected.filter((x) => x !== "top" && x !== "stack")) {
      await expect(page.locator(`#${id} h2`).first(), `#${id} heading`).toBeVisible({ timeout: 15_000 }).catch(async () => {
        await page.locator(`#${id}`).scrollIntoViewIfNeeded();
        await expect(page.locator(`#${id} h2`).first(), `#${id} heading`).toBeVisible();
      });
    }
  });
});

test("experience heading follows the Work / Education tab", async ({ page }) => {
  await page.goto("/");
  const heading = page.locator("#experience-heading");
  await heading.scrollIntoViewIfNeeded();
  await expect(heading).toHaveText("experience");

  await page.getByRole("tablist", { name: "Experience type" }).getByRole("tab", { name: /Education/ }).click();
  await expect(heading).toHaveText("education");
  await expect(page.locator("#experience")).toContainText("Where I studied");

  await page.getByRole("tablist", { name: "Experience type" }).getByRole("tab", { name: /Work/ }).click();
  await expect(heading).toHaveText("experience");
});
