/**
 * Lets the palette place new items where the user is looking. The canvas registers a getter
 * while mounted because scroll position lives in the DOM, not in the store.
 */
type Point = { x: number; y: number };

let getCenter: (() => Point | null) | null = null;

export function registerCanvasViewport(getter: () => Point | null): () => void {
  getCenter = getter;
  return () => {
    if (getCenter === getter) getCenter = null;
  };
}

export function visibleCanvasCenter(): Point | undefined {
  return getCenter?.() ?? undefined;
}
