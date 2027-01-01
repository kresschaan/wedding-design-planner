import { expect, test } from "@playwright/test";
import { canvasPosition, dragBy, openDemo } from "./demo";

test("adds an item, then undoes and redoes it", async ({ page }) => {
  const canvas = await openDemo(page);
  const items = canvas.locator('[role="button"][aria-pressed]');
  const before = await items.count();

  await page.getByRole("button", { name: "Open Venue library" }).click();
  await page.getByRole("button", { name: "Add Gift table" }).click();
  await expect(items).toHaveCount(before + 1);

  await page.keyboard.press("ControlOrMeta+z");
  await expect(items).toHaveCount(before);
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(items).toHaveCount(before + 1);
});

test("a click selects without moving, and a drag moves", async ({ page }) => {
  const canvas = await openDemo(page);
  const booth = canvas.getByRole("button", { name: /^Photo booth/i });
  const start = await canvasPosition(booth);

  await booth.click();
  await expect(booth).toHaveAttribute("aria-pressed", "true");
  expect(await canvasPosition(booth)).toEqual(start);
  await expect(page.getByText("Unsaved changes")).toBeHidden();

  await dragBy(page, booth, -60, 0);
  expect(await canvasPosition(booth)).toEqual({ left: start.left - 60, top: start.top });

  // The whole drag is one undo step.
  await page.keyboard.press("ControlOrMeta+z");
  expect(await canvasPosition(booth)).toEqual(start);
});

test("dragging a table carries its chair ring without bending it", async ({ page }) => {
  const canvas = await openDemo(page);
  const items = canvas.locator('[role="button"][aria-pressed]');
  const before = await Promise.all((await items.all()).map(canvasPosition));

  await dragBy(page, canvas.getByRole("button", { name: /Table 1$/ }), 47, -33);

  const after = await Promise.all((await items.all()).map(canvasPosition));
  const shifts = after
    .map((to, i) => `${to.left - before[i].left},${to.top - before[i].top}`)
    .filter((shift) => shift !== "0,0");
  expect(shifts).toHaveLength(7); // the table and its six chairs
  expect(new Set(shifts).size).toBe(1);
});

test("supports selecting, moving and deleting from the keyboard", async ({ page }) => {
  const canvas = await openDemo(page);
  const gift = canvas.getByRole("button", { name: /^Gift/ });
  const start = await canvasPosition(gift);

  await gift.focus();
  await page.keyboard.press("Enter");
  await expect(gift).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Shift+ArrowRight");
  expect(await canvasPosition(gift)).toEqual({ left: start.left + 1, top: start.top });

  await page.keyboard.press("Delete");
  await expect(gift).toBeHidden();
});

test("keeps spaces and new lines while typing guest names", async ({ page }) => {
  const canvas = await openDemo(page);
  await canvas.getByRole("button", { name: /Table 1$/ }).click();
  await page.getByRole("button", { name: "Open Properties" }).click();
  await page.getByRole("tab", { name: "Guests" }).click();

  const guests = page.getByLabel("Guest names (one per line)");
  await guests.fill("");
  await guests.pressSequentially("Casey Brook\nDana Moss");
  await expect(guests).toHaveValue("Casey Brook\nDana Moss");
});

test("lets a canvas width be typed digit by digit", async ({ page }) => {
  await openDemo(page);
  const width = page.getByLabel("Canvas width");
  await width.fill("");
  await width.pressSequentially("1900");
  await width.press("Enter");
  await expect(width).toHaveValue("1900");
});

test("saves in the browser and restores after a reload", async ({ page }) => {
  const canvas = await openDemo(page);
  await canvas.getByRole("button", { name: /^Gift/ }).click();
  await page.keyboard.press("Delete");
  await page.getByRole("button", { name: "Save now" }).click();
  await expect(page.getByText("Layout saved")).toBeVisible();

  await page.reload();
  await expect(canvas.getByRole("button", { name: /^Bar/ })).toBeVisible();
  await expect(canvas.getByRole("button", { name: /^Gift/ })).toHaveCount(0);

  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Reset demo" }).click();
  await expect(canvas.getByRole("button", { name: /^Gift/ })).toBeVisible();
});

test("offers unsaved work again after the page was closed", async ({ page }) => {
  const canvas = await openDemo(page);
  await canvas.getByRole("button", { name: /^Gift/ }).click();
  await page.keyboard.press("Delete");
  await expect(page.getByText("Unsaved changes")).toBeVisible();

  page.once("dialog", (dialog) => void dialog.accept());
  await page.reload();
  await expect(canvas.getByRole("button", { name: /^Gift/ })).toBeVisible();
  await page.getByRole("button", { name: "Restore" }).click();
  await expect(canvas.getByRole("button", { name: /^Gift/ })).toHaveCount(0);
});

test("replaces the canvas with the sample from the menu as one undo step", async ({ page }) => {
  const canvas = await openDemo(page);
  const items = canvas.locator('[role="button"][aria-pressed]');
  const before = await items.count();

  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Canvas", exact: true }).click();
  await page.getByRole("menuitem", { name: /sample/i }).click();
  await expect(items).not.toHaveCount(before);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(items).toHaveCount(before);
});

test("renders the layout in 3D", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await openDemo(page);
  await page.getByRole("button", { name: "3D ballroom" }).click();
  await expect(page.locator("canvas")).toBeVisible();
  // The first 3D render can block the page for several seconds on CI.
  await expect
    .poll(() => page.locator("canvas").evaluate((c) => c.clientWidth), { timeout: 20_000 })
    .toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
