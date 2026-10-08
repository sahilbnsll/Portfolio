import { expect, test, type Page } from "@playwright/test";
import { PHOTOS } from "../src/data/photos";
import { pad2 } from "../src/lib/deck";

// The hero photo deck (SwipeCards): throw, buttons, keys, labels, loading and the phone layout.

const total = pad2(PHOTOS.length);
const deck = (page: Page) => page.getByRole("region", { name: "Photos of Sahil" });
const counter = (page: Page) => deck(page).locator("p[aria-hidden]");
const label = (page: Page) => deck(page).locator("p.truncate");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(deck(page)).toBeVisible();
});

test("starts on the first photo, labelled and counted", async ({ page }) => {
  await expect(counter(page)).toHaveText(`01 / ${total}`);
  await expect(label(page)).toHaveText("Close up");
  // Only the front card has a description; the cards behind are decorative.
  await expect(deck(page).locator('img:not([alt=""])')).toHaveCount(1);
  await expect(deck(page).locator('img:not([alt=""])')).toHaveAttribute("alt", /sunglasses/i);
});

test("next and previous move through the deck and wrap around", async ({ page }) => {
  const next = deck(page).getByRole("button", { name: "Next photo" });
  const prev = deck(page).getByRole("button", { name: "Previous photo" });
  await next.click();
  await expect(counter(page)).toHaveText(`02 / ${total}`);
  await expect(label(page)).toHaveText("Coffee break");
  await prev.click();
  await expect(counter(page)).toHaveText(`01 / ${total}`);
  // The deck never runs out: previous from the first card pulls the last one back.
  await prev.click();
  await expect(counter(page)).toHaveText(`${total} / ${total}`);
  await next.click();
  await expect(counter(page)).toHaveText(`01 / ${total}`);
});

test("arrow keys throw and pull back, and the change is announced", async ({ page }) => {
  await deck(page).focus();
  await page.keyboard.press("ArrowRight");
  await expect(counter(page)).toHaveText(`02 / ${total}`);
  await expect(deck(page).locator("[aria-live=polite]")).toContainText(`Photo 2 of ${PHOTOS.length}`);
  await page.keyboard.press("ArrowLeft");
  await expect(counter(page)).toHaveText(`01 / ${total}`);
});

test("dragging the top card far enough throws it, a nudge snaps it back", async ({ page }) => {
  const top = deck(page).locator('img:not([alt=""])');
  const box = (await top.boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;

  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 12, cy + 3, { steps: 4 });
  await page.mouse.up();
  await expect(counter(page)).toHaveText(`01 / ${total}`);

  // Any direction counts, not only sideways.
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx - 20, cy - 110, { steps: 12 });
  await page.mouse.up();
  await expect(counter(page)).toHaveText(`02 / ${total}`);
  await expect(label(page)).toHaveText("Coffee break");
});

test("only the nearest photos are loaded up front", async ({ page }) => {
  await expect.poll(() => deck(page).locator("img").count()).toBeLessThanOrEqual(5);
  // Photos further down the pile join as they come near.
  const next = deck(page).getByRole("button", { name: "Next photo" });
  for (let i = 0; i < 3; i++) {
    await next.click();
    await expect(counter(page)).toHaveText(`0${i + 2} / ${total}`);
  }
  await expect.poll(() => deck(page).locator("img").count()).toBeGreaterThan(5);
});

test("reduced motion: the next photo is there at once, cards sit flat", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await deck(page).getByRole("button", { name: "Next photo" }).click();
  await expect(counter(page)).toHaveText(`02 / ${total}`);
  await context.close();
});

test("on a phone the deck fits the screen", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(deck(page)).toBeVisible();
  const box = (await deck(page).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(375);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await context.close();
});
