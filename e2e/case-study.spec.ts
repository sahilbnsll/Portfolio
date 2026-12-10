import { expect, test } from "@playwright/test";

// The walkthroughs every case study gets from its own data (components/projects/CaseWalkthrough.tsx).

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      sessionStorage.setItem("eh-splash", "1");
    } catch {
      /* storage blocked */
    }
  });
});

test("the architecture steps through one part at a time, by click and by arrow key", async ({ page }) => {
  await page.goto("/projects/iac-migration");
  const tabs = page.getByRole("tablist", { name: /Parts of/ }).getByRole("tab");
  await expect(tabs).toHaveCount(3);
  await expect(page.getByRole("tabpanel")).toHaveCount(1); // only the selected part is shown
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("Legacy Migration");
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(2)).toBeFocused();
  await expect(page.getByRole("tabpanel")).toContainText("Validation");
});

test("a failed check stops the case-study pipeline before its last stage", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects/iac-migration");
  await page.getByRole("button", { name: "Run the pipeline" }).click();
  await expect(page.getByText("All 3 stages passed.")).toBeVisible();
  await page.getByLabel("Fail a check").check();
  await page.getByRole("button", { name: "Run again" }).click();
  await expect(page.getByText("Stopped at “Plan Review”. Nothing after it ran.")).toBeVisible();
});
