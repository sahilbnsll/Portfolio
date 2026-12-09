import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The terminal window: opened from the header, a macOS-style window with working traffic
// lights, a real shell inside (engine details are unit-tested in src/lib/terminal).

const win = (page: Page) => page.locator("#terminal-window");
const input = (page: Page) => page.getByLabel("Terminal command input");
const log = (page: Page) => page.getByRole("log", { name: "Terminal output" });

async function openTerminal(page: Page, path = "/") {
  await page.goto(path);
  await clickToggle(page);
  await expect(win(page)).toHaveAttribute("data-ready", "true", { timeout: 30_000 }); // intro finished
  await expect(win(page)).toBeVisible();
}

/**
 * Click the header's terminal button. On the home page the header stays out of view until the hero
 * has scrolled away (the hero has its own nav bar), so scroll past the hero first.
 */
async function clickToggle(page: Page) {
  const toggle = page.locator("#terminal-toggle");
  if (new URL(page.url()).pathname === "/") {
    await page.evaluate(() => {
      if (window.scrollY <= window.innerHeight * 0.85) window.scrollTo(0, window.innerHeight);
    });
    await expect(toggle).toBeInViewport();
  }
  await toggle.click();
}

async function run(page: Page, command: string) {
  await input(page).fill(command);
  await input(page).press("Enter");
}

test.describe("desktop", () => {
  test("opens from the header, types its own neofetch intro, and focuses the prompt", async ({ page }) => {
    await page.goto("/");
    await expect(win(page)).toHaveCount(0); // nothing loaded until it is asked for
    await clickToggle(page);
    await expect(page.getByRole("dialog", { name: "Terminal" })).toBeVisible();
    await expect(win(page)).toHaveAttribute("data-ready", "true", { timeout: 30_000 });
    await expect(log(page)).toContainText("Last login:");
    await expect(log(page)).toContainText("neofetch");
    await expect(log(page)).toContainText("Next.js");
    await expect(input(page)).toBeFocused();
    await expect(page.locator("#terminal-toggle")).toHaveAttribute("aria-expanded", "true");
  });

  test("runs commands, remembers them (↑), completes with Tab and clears with Ctrl+L", async ({ page }) => {
    await openTerminal(page);
    await run(page, "ls");
    await expect(log(page)).toContainText("projects/");
    await expect(input(page)).toHaveValue("");

    await input(page).press("ArrowUp");
    await expect(input(page)).toHaveValue("ls");
    await input(page).press("ArrowDown");
    await expect(input(page)).toHaveValue("");

    await input(page).fill("cd pro");
    await input(page).press("Tab");
    await expect(input(page)).toHaveValue("cd projects/");
    await input(page).press("Enter");
    await expect(win(page).getByText("sahil — projects — zsh")).toBeVisible();

    await run(page, "ls");
    await expect(log(page)).toContainText("merchant-platform.md");
    await input(page).press("Control+l");
    await expect(log(page)).not.toContainText("merchant-platform.md");
  });

  test("reports errors like a shell, with a suggestion", async ({ page }) => {
    await openTerminal(page);
    await run(page, "lss");
    await expect(log(page)).toContainText("zsh: command not found: lss");
    await expect(log(page)).toContainText("Did you mean `ls`?");
    await run(page, "cat nope.md");
    await expect(log(page)).toContainText("cat: nope.md: No such file or directory");
  });

  test("traffic lights: minimize folds to a chip, restore keeps the session", async ({ page }) => {
    await openTerminal(page);
    await run(page, "whoami");
    await expect(log(page)).toContainText("DevOps & Cloud Infrastructure Engineer");

    await win(page).getByRole("button", { name: "Minimize terminal" }).click();
    await expect(win(page)).toHaveAttribute("data-state", "minimized");
    await expect(win(page)).toBeHidden();
    const chip = page.getByRole("button", { name: "Restore terminal" }).last();
    await expect(chip).toBeVisible();
    await expect(page.locator("#terminal-toggle")).toBeFocused();

    await chip.click();
    await expect(win(page)).toHaveAttribute("data-state", "open");
    await expect(win(page)).toBeVisible();
    await expect(log(page)).toContainText("DevOps & Cloud Infrastructure Engineer"); // scrollback kept
  });

  test("traffic lights: green toggles full screen, red closes and returns focus", async ({ page }) => {
    await openTerminal(page);
    const green = win(page).getByRole("button", { name: /full screen/ });
    await expect(green).toHaveAttribute("aria-pressed", "false");
    const normal = (await win(page).boundingBox())!;
    await green.click();
    await expect(win(page)).toHaveAttribute("data-maximized", "true");
    await expect.poll(async () => (await win(page).boundingBox())!.width, { timeout: 5000 }).toBeGreaterThan(1240);
    expect((await win(page).boundingBox())!.height).toBeGreaterThan(normal.height + 100);
    await expect(win(page).getByRole("button", { name: "Exit full screen" })).toHaveAttribute("aria-pressed", "true");
    await win(page).getByRole("button", { name: "Exit full screen" }).click();
    await expect.poll(async () => (await win(page).boundingBox())!.width, { timeout: 5000 }).toBeLessThan(1000);

    await win(page).getByRole("button", { name: "Close terminal" }).click();
    await expect(win(page)).toHaveAttribute("data-state", "closed");
    await expect(win(page)).toBeHidden();
    await expect(page.locator("#terminal-toggle")).toBeFocused();
  });

  test("the title bar zooms on double-click", async ({ page }) => {
    await openTerminal(page);
    await win(page).getByText("sahil — ~ — zsh").dblclick();
    await expect(win(page)).toHaveAttribute("data-maximized", "true");
  });

  test("closing keeps the session; reopening does not replay the intro", async ({ page }) => {
    await openTerminal(page);
    await run(page, "pwd");
    await page.keyboard.press("Escape");
    await expect(win(page)).toBeHidden();
    await clickToggle(page);
    await expect(win(page)).toBeVisible();
    await expect(log(page)).toContainText("/Users/sahil");
    await expect(log(page).getByText(/Last login:/)).toHaveCount(1);
  });

  test("Ctrl+` toggles the window from anywhere", async ({ page }) => {
    await page.goto("/blog");
    await page.keyboard.press("Control+Backquote");
    await expect(win(page)).toHaveAttribute("data-state", "open", { timeout: 30_000 });
    await page.keyboard.press("Control+Backquote");
    await expect(win(page)).toHaveAttribute("data-state", "closed");
  });

  test("open <page> navigates and then gets out of the way", async ({ page }) => {
    await openTerminal(page);
    await run(page, "open projects");
    await expect(page).toHaveURL(/\/projects$/, { timeout: 45_000 }); // first dev compile of the route
    await expect(win(page)).toHaveAttribute("data-state", "minimized");
  });

  test("scroll-to targets on the home page, and exit closes", async ({ page }) => {
    await openTerminal(page);
    await run(page, "open github");
    await expect(win(page)).toHaveAttribute("data-state", "minimized");
    await expect.poll(() => page.evaluate(() => document.getElementById("activity")!.getBoundingClientRect().top < innerHeight)).toBe(true);
    await page.getByRole("button", { name: "Restore terminal" }).last().click();
    await run(page, "exit");
    await expect(win(page)).toHaveAttribute("data-state", "closed");
  });

  test("theme command switches the whole site", async ({ page }) => {
    await openTerminal(page);
    await run(page, "theme dark");
    await expect(page.locator("html")).toHaveClass(/dark/);
    await run(page, "theme light");
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("pipes, chaining and filesystem search work end to end", async ({ page }) => {
    await openTerminal(page);
    await run(page, "cd blog && ls | grep terraform");
    await expect(log(page)).toContainText(/terraform/i);
    await run(page, "grep -ri pgbouncer ~");
    await expect(log(page)).toContainText("incident-01.log");
  });

  test("the home page's launcher opens the same window", async ({ page }) => {
    await page.goto("/");
    await page.locator("#terminal").getByRole("button", { name: "Open terminal" }).click();
    await expect(win(page)).toHaveAttribute("data-state", "open", { timeout: 30_000 });
    await expect(page.locator("#terminal-toggle")).toHaveAttribute("aria-expanded", "true");
  });

  test("a key press skips the typed intro", async ({ page }) => {
    await page.goto("/");
    await clickToggle(page);
    await expect(win(page)).toBeVisible();
    await page.keyboard.press("x"); // focus is in the window; the intro has not finished typing yet
    await expect(win(page)).toHaveAttribute("data-ready", "true", { timeout: 10_000 });
    await expect(log(page)).toContainText("Packages");
  });
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("is a bottom sheet with a scrim that does not pop the keyboard open", async ({ page }) => {
    await page.goto("/");
    await clickToggle(page);
    await expect(win(page)).toHaveAttribute("data-ready", "true", { timeout: 30_000 });
    const box = (await win(page).boundingBox())!;
    expect(box.width).toBeGreaterThan(385); // full width
    expect(box.y + box.height).toBeGreaterThan(838); // against the bottom edge
    expect(box.height).toBeLessThan(700);
    await expect(input(page)).not.toBeFocused();
    await expect(win(page)).toBeFocused();

    // Tapping the dimmed page minimizes.
    await page.touchscreen.tap(195, 40);
    await expect(win(page)).toHaveAttribute("data-state", "minimized");
  });

  test("quick-command chips run without typing", async ({ page }) => {
    await page.goto("/");
    await clickToggle(page);
    await expect(win(page)).toHaveAttribute("data-ready", "true", { timeout: 30_000 });
    await win(page).getByRole("button", { name: "contact" }).tap();
    await expect(log(page)).toContainText("connect@sahilbansal.net");
  });

  test("full screen covers the viewport", async ({ page }) => {
    await page.goto("/");
    await clickToggle(page);
    await expect(win(page)).toHaveAttribute("data-ready", "true", { timeout: 30_000 });
    await win(page).getByRole("button", { name: "Enter full screen" }).tap();
    await expect.poll(async () => (await win(page).boundingBox())!.height, { timeout: 5000 }).toBeGreaterThan(830);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("opens with the intro already done", async ({ page }) => {
    await page.goto("/");
    await clickToggle(page);
    await expect(win(page)).toHaveAttribute("data-ready", "true", { timeout: 15_000 });
    await expect(log(page)).toContainText("Packages");
  });
});

test.describe("accessibility", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`no serious violations with the terminal open (${theme})`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await openTerminal(page);
      await run(page, "help");
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .exclude(".maplibregl-map")
        .analyze();
      const blocking = results.violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target.join(" ")}`);
      expect(blocking).toEqual([]);
    });
  }
});
