import { expect, test } from "@playwright/test";

// The site shell: landmarks, current-page state, the hero name and route-scoped CSS.

test("primary navigation is labelled and marks the current page", async ({ page }) => {
  await page.goto("/blog");
  const nav = page.getByRole("navigation", { name: "Primary" });
  await expect(nav).toBeVisible();
  await expect(nav.getByRole("link", { name: "blog" })).toHaveAttribute("aria-current", "page");
  await expect(nav.locator("[aria-current]")).toHaveCount(1);
});

test("hero name is one string for assistive technology and crawlers", async ({ page }) => {
  await page.goto("/");
  const h1 = page.getByRole("heading", { level: 1 });
  // The drawn greeting, then the full name and role as screen-reader-only text (for assistive
  // technology and search engines, src/components/home/HomePage.tsx).
  await expect(h1).toHaveText(/^hi, sahil here\.\s*👋\s*Sahil Bansal, DevOps, Cloud and Infrastructure Engineer$/);
  // Letters are drawn from a pseudo-element, so the greeting's text exists exactly once.
  expect(await h1.evaluate((el) => (el.textContent ?? "").match(/sahil/g)?.length)).toBe(1);
});

test("mobile menu button reports and controls its menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = page.getByRole("button", { name: "Open menu" });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await button.click();
  await expect(page.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
  const menu = page.getByRole("navigation", { name: "Mobile" });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("link", { name: "home" })).toHaveAttribute("aria-current", "page");
});

test("the map stylesheet is only loaded where the map is", async ({ page }) => {
  const hasMapCss = () =>
    page.evaluate(() =>
      [...document.styleSheets].some((sheet) => {
        try {
          return [...sheet.cssRules].some((r) => (r as CSSStyleRule).selectorText?.includes(".maplibregl-map"));
        } catch {
          return false;
        }
      }),
    );
  await page.goto("/blog");
  await page.waitForLoadState("networkidle");
  expect(await hasMapCss()).toBe(false);
  await page.goto("/");
  await expect.poll(hasMapCss, { timeout: 20_000 }).toBe(true);
});
