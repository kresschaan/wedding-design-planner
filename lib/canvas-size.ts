/** Pixel bounds for layout page width/height (editor + dashboard). */
export const CANVAS_PIXEL_BOUNDS = { min: 400, max: 5600 } as const;

export function clampCanvasDimension(n: number, fallback: number): number {
  const x = Number.isFinite(n) ? Math.round(n) : fallback;
  return Math.min(CANVAS_PIXEL_BOUNDS.max, Math.max(CANVAS_PIXEL_BOUNDS.min, x));
}
