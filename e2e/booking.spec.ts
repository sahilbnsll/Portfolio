import { expect, test } from "@playwright/test";

// The booking panel on the contact page (components/contact/BookCall.tsx). Cal.com itself is never
// contacted: every request to it is answered by a stand-in page that behaves like the real booking
// page (it can report a finished booking to its parent the way Cal.com's embed does).

const STAND_IN = `<!doctype html><html><body>
  <p>Stand-in booking page</p>
  <button id="book" onclick="parent.postMessage({ originator: 'CAL', type: 'bookingSuccessful', namespace: '', fullType: 'CAL::bookingSuccessful', data: {} }, '*')">Confirm</button>
</body></html>`;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      sessionStorage.setItem("eh-splash", "1");
    } catch {
      /* storage blocked */
    }
  });
});

async function standIn(page: import("@playwright/test").Page) {
  const calls: string[] = [];
  await page.route(/^https:\/\/(app\.)?cal\.com\//, (route) => {
    calls.push(route.request().url());
    return route.fulfill({ status: 200, contentType: "text/html", body: STAND_IN });
  });
  return calls;
}

test("the calendar opens on the page, loads only when asked, and closes with Escape", async ({ page }) => {
  const calls = await standIn(page);
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && !m.location().url.includes("/_vercel/") && errors.push(m.text()));
  await page.goto("/contact");

  const book = page.getByRole("link", { name: "Book a 15-min call" });
  await expect(book).toBeVisible();
  // nothing is fetched from Cal.com before someone asks to book
  expect(calls).toEqual([]);

  await book.click();
  const dialog = page.getByRole("dialog", { name: "Pick a time that suits you" });
  await expect(dialog).toBeVisible();
  const frame = dialog.locator("iframe");
  await expect(frame).toHaveAttribute("src", /^https:\/\/cal\.com\/sahilbansal\/quick-chat-with-sahil\?embed=true.*theme=light/);
  await expect(page.frameLocator("dialog iframe").getByText("Stand-in booking page")).toBeVisible();
  await expect(page).toHaveURL(/\/contact$/); // the visitor never left the site
  expect(calls.length).toBeGreaterThan(0);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(book).toBeFocused(); // focus goes back to the button that opened it
  // in the production build the CSP must allow the frame (and nothing logged a violation)
  expect(errors.filter((e) => /Content Security Policy|frame-src/i.test(e))).toEqual([]);
});

test("a finished booking is confirmed in the panel", async ({ page }) => {
  await standIn(page);
  await page.goto("/contact");
  await page.getByRole("link", { name: "Book a 15-min call" }).click();
  await page.frameLocator("dialog iframe").getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByRole("dialog", { name: /See you then/ })).toBeVisible();
  await page.getByRole("button", { name: "Close booking" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("the calendar follows the dark theme", async ({ page }) => {
  await standIn(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.goto("/contact");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("link", { name: "Book a 15-min call" }).click();
  await expect(page.locator("dialog iframe")).toHaveAttribute("src", /theme=dark/);
});

test("without the panel the button is still a plain link to Cal.com", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.getByRole("link", { name: "Book a 15-min call" })).toHaveAttribute(
    "href",
    "https://cal.com/sahilbansal/quick-chat-with-sahil",
  );
});
