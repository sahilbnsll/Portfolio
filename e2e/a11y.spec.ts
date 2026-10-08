import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Automated WCAG 2.2 AA checks (axe-core) on the main routes, in both themes. Fails on
// serious or critical violations; minor/moderate ones are printed for follow-up.
// Axe catches roughly a third of real issues: keyboard and screen-reader passes still matter.

const ROUTES = ["/", "/projects", "/projects/lumacv", "/blog", "/blog/frontend-is-not-a-security-boundary", "/blog/your-pipeline-has-more-access-than-your-engineers", "/contact", "/resume"];

for (const theme of ["light", "dark"] as const) {
  for (const route of ROUTES) {
    test(`${route} has no serious accessibility violations (${theme})`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.emulateMedia({ reducedMotion: "reduce" }); // settle entrance animations instantly
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      // Reveal every section so whileInView content is in its final state.
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 60));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(800);

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        // Third-party content is not ours to fix: the map canvas and the Cal.com booking embed.
        .exclude(".maplibregl-map")
        .exclude('iframe[src*="cal.com"]')
        .analyze();

      const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      const summary = (vs: typeof results.violations) =>
        vs.map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target.join(" ")}`);
      const minor = results.violations.filter((v) => !blocking.includes(v));
      if (minor.length) console.log(`[a11y ${theme} ${route}] non-blocking:\n  ` + summary(minor).join("\n  "));
      expect(summary(blocking)).toEqual([]);
    });
  }
}
