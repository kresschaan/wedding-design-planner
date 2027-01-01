import { expect, test } from "@playwright/test";
import { openDemo } from "./demo";

test("fits a phone and adds an item by tapping", async ({ page }) => {
  const canvas = await openDemo(page);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  const items = canvas.locator('[role="button"][aria-pressed]');
  const before = await items.count();
  await page.getByRole("button", { name: "Open venue library" }).tap();
  await page.getByRole("button", { name: "Add Gift table" }).tap();
  await expect(items).toHaveCount(before + 1);
});
