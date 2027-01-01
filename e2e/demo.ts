import { expect, type Locator, type Page } from "@playwright/test";

/** Opens a fresh demo. Each test gets its own browser context, so storage starts empty. */
export async function openDemo(page: Page): Promise<Locator> {
  await page.goto("/demo");
  const canvas = page.getByRole("application", { name: "Venue layout canvas" });
  await expect(canvas).toBeVisible();
  await expect(canvas.getByRole("button", { name: /Dance floor/i })).toBeVisible();
  return canvas;
}

/** Position in canvas units, independent of zoom and scrolling. */
export async function canvasPosition(item: Locator): Promise<{ left: number; top: number }> {
  return item.evaluate((element) => {
    const style = (element as HTMLElement).style;
    return { left: Number.parseFloat(style.left), top: Number.parseFloat(style.top) };
  });
}

export async function dragBy(page: Page, item: Locator, dx: number, dy: number): Promise<void> {
  const box = await item.boundingBox();
  if (!box) throw new Error("Item is not visible");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 6 });
  await page.mouse.up();
}
