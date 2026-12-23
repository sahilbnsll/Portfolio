import { expect, test } from "@playwright/test";

// The AWS savings estimator: a real bill goes in, a plan comes out, and it can be shared.
const EC2 = "Amazon Elastic Compute Cloud - Compute";
const group = (service: string, usage: string, cost: number, quantity: number) => ({
  Keys: [service, usage],
  Metrics: { UnblendedCost: { Amount: String(cost) }, UsageQuantity: { Amount: String(quantity) } },
});
const BILL = JSON.stringify({
  GroupDefinitions: [{ Key: "SERVICE" }, { Key: "USAGE_TYPE" }],
  ResultsByTime: [
    {
      TimePeriod: { Start: "2026-11-01", End: "2026-12-01" },
      Groups: [
        group(EC2, "USE1-BoxUsage:m6i.large", 5000, 50000),
        group("EC2 - Other", "USE1-EBS:VolumeUsage.gp2", 800, 8000),
      ],
    },
  ],
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("eh-splash", "1"));
  await page.goto("/aws-savings");
});

test("reads a pasted bill and keeps it after a reload", async ({ page }) => {
  await expect(async () => {
    await page.getByRole("button", { name: "Use my real bill" }).click();
    await expect(page.getByLabel("Or paste what it says")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByLabel("Or paste what it says").fill('{"not":"a bill"}');
  await page.getByRole("button", { name: "Read my bill" }).click();
  await expect(page.getByText("isn't from Cost Explorer")).toBeVisible();

  await page.getByLabel("Or paste what it says").fill(BILL);
  await page.getByRole("button", { name: "Read my bill" }).click();
  await expect(page.getByLabel("Total a month")).toHaveValue("5800");
  await expect(page.getByText("Your 8,000 GB of gp2").first()).toBeVisible();

  await page.getByRole("checkbox", { name: "Rightsize: done" }).check();
  await expect(page.getByText(/^Done so far:/).first()).toBeVisible();
  await page.waitForTimeout(500); // saving waits for a pause in typing
  await page.reload();
  await expect(page.getByLabel("Total a month")).toHaveValue("5800");
  await expect(page.getByRole("checkbox", { name: "Rightsize: done" })).toBeChecked();
});

test("opens a shared plan from a link, and says when a link is broken", async ({ page }) => {
  const packed = Buffer.from(JSON.stringify({ lines: { s3: 4321 }, source: "Shared" })).toString("base64url");
  await page.goto("about:blank");
  await page.goto(`/aws-savings#plan=${packed}`);
  await expect(page.getByLabel("Total a month")).toHaveValue("4321");
  await expect(page).not.toHaveURL(/#/);
  await page.goto("about:blank");
  await page.goto("/aws-savings#plan=broken");
  await expect(page.getByText("That link is broken")).toBeVisible();
});
