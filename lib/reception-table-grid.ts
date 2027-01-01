import type { CanvasObject, VenueSetting } from "@/types/layout";
import { chairRingEnvelopeRadiusPx, OBJECT_EDGE_CLEARANCE_PX } from "@/lib/chair-ring-layout";
import { chairRingSpanPxForVenue } from "@/lib/layout-chair-span";

/** Walkable gap between furniture edges or chair rings (~1″ on the floor-plan scale). */
export { OBJECT_EDGE_CLEARANCE_PX };

/** Extra px between two seated tables' chair envelopes (walkable aisle). */
export const TABLE_PAIR_CUSHION_PX = OBJECT_EDGE_CLEARANCE_PX;

/** @deprecated Same as `TABLE_PAIR_CUSHION_PX` — kept for imports. */
export const BALLROOM_TABLE_PAIR_CUSHION_PX = TABLE_PAIR_CUSHION_PX;

/** Garden lawns: slightly more lawn between groups. */
export const GARDEN_TABLE_PAIR_CUSHION_PX = 36;

/** Walkable gap between a seated table and plain furniture with no chairs. */
export const FURNITURE_ROW_GAP_PX = OBJECT_EDGE_CLEARANCE_PX;

/** Starter templates: minimum ~3″ aisles between guest table groups (drag-time spacing stays 1″). */
export const TEMPLATE_TABLE_PAIR_CUSHION_PX = OBJECT_EDGE_CLEARANCE_PX * 3;

/** Starter templates: minimum ~5″ when spreading must fall back to tight packing. */
export const TEMPLATE_TABLE_PAIR_CUSHION_MIN_PX = OBJECT_EDGE_CLEARANCE_PX * 5;

export type HorizontalRowItem = {
  width: number;
  height: number;
  /** When set, chair envelope clearance is used to the next item. */
  seatCount?: number;
};

export function tablePairCushionPx(venue: VenueSetting): number {
  if (venue === "outdoor_garden") return GARDEN_TABLE_PAIR_CUSHION_PX;
  if (venue === "ballroom") return BALLROOM_TABLE_PAIR_CUSHION_PX;
  return TABLE_PAIR_CUSHION_PX;
}

function tableCenter(o: Pick<CanvasObject, "x" | "y" | "width" | "height">): [number, number] {
  return [o.x + o.width / 2, o.y + o.height / 2];
}

/** Clearance radius for a table with no seats — bbox half-extent plus walkable edge gap. */
export function tableFootprintEnvelopeRadiusPx(
  table: Pick<CanvasObject, "width" | "height">,
  edgeClearancePx: number = OBJECT_EDGE_CLEARANCE_PX,
): number {
  return Math.max(table.width, table.height) / 2 + edgeClearancePx;
}

/** Distance from table center to the outside edge of its chair ring (or footprint when unseated). */
export function tableChairEnvelopeRadiusPx(
  table: Pick<CanvasObject, "width" | "height" | "meta" | "type">,
  chairSpanPx: number,
  seatCount?: number,
): number {
  const seats = seatCount ?? table.meta?.seatCount ?? 0;
  if (seats <= 0) {
    return tableFootprintEnvelopeRadiusPx(table);
  }
  return chairRingEnvelopeRadiusPx(table, chairSpanPx, seats);
}

/** Minimum center-to-center distance so two tables' chair rings do not overlap. */
export function minTableCenterDistancePx(
  a: Pick<CanvasObject, "width" | "height" | "meta" | "type">,
  b: Pick<CanvasObject, "width" | "height" | "meta" | "type">,
  chairSpanPx: number,
  cushionPx: number = TABLE_PAIR_CUSHION_PX,
): number {
  return (
    tableChairEnvelopeRadiusPx(a, chairSpanPx) +
    tableChairEnvelopeRadiusPx(b, chairSpanPx) +
    cushionPx
  );
}

export type SpacedRoundTableGridOptions = {
  count: number;
  columns: number;
  /** Top-left of the first table. */
  originX: number;
  originY: number;
  tableSize?: number;
  seatCount?: number;
  chairSpanPx?: number;
  cushionPx?: number;
  venue?: VenueSetting;
};

/**
 * Top-left positions for round guest tables on a regular grid with enough clearance
 * for auto-placed chair rings (venue-aware chair span).
 */
export function spacedRoundTableTopLefts({
  count,
  columns,
  originX,
  originY,
  tableSize = 140,
  seatCount = 6,
  venue = "ballroom",
  chairSpanPx = chairRingSpanPxForVenue(venue),
  cushionPx = tablePairCushionPx(venue),
}: SpacedRoundTableGridOptions): { x: number; y: number }[] {
  if (count <= 0 || columns <= 0) return [];

  const rows = Math.ceil(count / columns);
  const tableStub = {
    width: tableSize,
    height: tableSize,
    type: "round_table" as const,
    meta: { seatCount },
  } as CanvasObject;
  const minDist = minTableCenterDistancePx(tableStub, tableStub, chairSpanPx, cushionPx);

  const half = tableSize / 2;
  const positions: { x: number; y: number }[] = [];
  for (let i = 0; i < count; i++) {
    const col = i % columns;
    const row = Math.floor(i / columns);
    const cx = originX + half + col * minDist;
    const cy = originY + half + row * minDist;
    positions.push({
      x: Math.round(cx - half),
      y: Math.round(cy - half),
    });
  }

  void rows;
  return positions;
}

export type FillSpacedRoundTableGridOptions = Omit<
  SpacedRoundTableGridOptions,
  "originX" | "originY"
> & {
  regionX: number;
  regionY: number;
  regionWidth: number;
  regionHeight: number;
};

/**
 * Place round guest tables on a grid, evenly spreading to fill a region while keeping
 * at least `cushionPx` between chair envelopes (for starter templates on large canvases).
 */
export function fillSpacedRoundTableGrid({
  count,
  columns,
  tableSize = 140,
  seatCount = 6,
  regionX,
  regionY,
  regionWidth,
  regionHeight,
  venue = "ballroom",
  chairSpanPx = chairRingSpanPxForVenue(venue),
  cushionPx = TEMPLATE_TABLE_PAIR_CUSHION_MIN_PX,
}: FillSpacedRoundTableGridOptions): { x: number; y: number }[] {
  if (count <= 0 || columns <= 0 || regionWidth <= 0 || regionHeight <= 0) return [];

  const rows = Math.ceil(count / columns);
  const tableStub = {
    width: tableSize,
    height: tableSize,
    type: "round_table" as const,
    meta: { seatCount },
  } as CanvasObject;
  const minCenterDist = minTableCenterDistancePx(tableStub, tableStub, chairSpanPx, cushionPx);

  const colStep =
    columns > 1
      ? Math.max(minCenterDist, (regionWidth - tableSize) / (columns - 1))
      : 0;
  const rowStep =
    rows > 1 ? Math.max(minCenterDist, (regionHeight - tableSize) / (rows - 1)) : 0;

  const gridW = tableSize + (columns - 1) * colStep;
  const gridH = tableSize + (rows - 1) * rowStep;
  const originX = regionX + (regionWidth - gridW) / 2;
  const originY = regionY + (regionHeight - gridH) / 2;
  const half = tableSize / 2;

  const positions: { x: number; y: number }[] = [];
  for (let i = 0; i < count; i++) {
    const col = i % columns;
    const row = Math.floor(i / columns);
    const cx = originX + half + col * colStep;
    const cy = originY + half + row * rowStep;
    positions.push({
      x: Math.round(cx - half),
      y: Math.round(cy - half),
    });
  }

  return positions;
}

export type UShapedTableRingOptions = {
  /** Rectangle to wrap on the left, right, and bottom (open toward smaller y / stage). */
  innerX: number;
  innerY: number;
  innerWidth: number;
  innerHeight: number;
  tableSize?: number;
  seatCount?: number;
  /** Tables stacked on each vertical arm. */
  sideCount?: number;
  /** Tables on the bottom arm (between the side arms). */
  bottomCount?: number;
  chairSpanPx?: number;
  cushionPx?: number;
  venue?: VenueSetting;
};

/**
 * U-shaped ring of round guest tables around a central feature (dance floor / stage).
 * Open at the top so the head table / AV area stays clear.
 */
export function uShapedTableTopLefts({
  innerX,
  innerY,
  innerWidth,
  innerHeight,
  tableSize = 140,
  seatCount = 6,
  sideCount = 2,
  bottomCount = 3,
  venue = "ballroom",
  chairSpanPx = chairRingSpanPxForVenue(venue),
  cushionPx = TEMPLATE_TABLE_PAIR_CUSHION_MIN_PX,
}: UShapedTableRingOptions): { x: number; y: number }[] {
  if (sideCount <= 0 && bottomCount <= 0) return [];

  const tableStub = {
    width: tableSize,
    height: tableSize,
    type: "round_table" as const,
    meta: { seatCount },
  } as CanvasObject;
  const minDist = minTableCenterDistancePx(tableStub, tableStub, chairSpanPx, cushionPx);
  const envR = tableChairEnvelopeRadiusPx(tableStub, chairSpanPx, seatCount);
  const outward = envR - tableSize / 2 + OBJECT_EDGE_CLEARANCE_PX;

  const positions: { x: number; y: number }[] = [];
  const half = tableSize / 2;

  const leftX = innerX - outward - tableSize;
  const rightX = innerX + innerWidth + outward;
  const sideSpan = sideCount > 0 ? tableSize + (sideCount - 1) * minDist : 0;
  const sideStartY = innerY + (innerHeight - sideSpan) / 2;

  for (let i = 0; i < sideCount; i++) {
    const cy = sideStartY + half + i * minDist;
    positions.push({
      x: Math.round(leftX),
      y: Math.round(cy - half),
    });
    positions.push({
      x: Math.round(rightX),
      y: Math.round(cy - half),
    });
  }

  if (bottomCount > 0) {
    const bottomY = innerY + innerHeight + outward;
    const bottomSpan = tableSize + (bottomCount - 1) * minDist;
    const bottomStartX = innerX + (innerWidth - bottomSpan) / 2;
    for (let i = 0; i < bottomCount; i++) {
      const cx = bottomStartX + half + i * minDist;
      positions.push({
        x: Math.round(cx - half),
        y: Math.round(bottomY),
      });
    }
  }

  return positions;
}

/** Furthest y (including chair envelope) reached by a U-shaped table ring. */
export function uShapedTableRingBottomY(
  positions: { x: number; y: number }[],
  tableSize: number,
  seatCount: number,
  chairSpanPx: number,
): number {
  if (positions.length === 0) return 0;
  const tableStub = {
    width: tableSize,
    height: tableSize,
    type: "round_table" as const,
    meta: { seatCount },
  } as CanvasObject;
  const below = tableChairEnvelopeRadiusPx(tableStub, chairSpanPx, seatCount) - tableSize / 2;
  let maxY = 0;
  for (const p of positions) {
    maxY = Math.max(maxY, p.y + tableSize + below);
  }
  return maxY;
}

/** Minimum canvas size to fit a spaced guest-table grid (px). */
export function minCanvasForSpacedRoundTableGrid(
  options: Pick<
    SpacedRoundTableGridOptions,
    "count" | "columns" | "tableSize" | "seatCount" | "venue" | "chairSpanPx" | "cushionPx"
  >,
  marginX = 120,
  marginY = 120,
): { width: number; height: number } {
  const positions = spacedRoundTableTopLefts({
    originX: marginX,
    originY: marginY,
    ...options,
  });
  const tableSize = options.tableSize ?? 140;
  let maxX = 0;
  let maxY = 0;
  for (const p of positions) {
    maxX = Math.max(maxX, p.x + tableSize);
    maxY = Math.max(maxY, p.y + tableSize);
  }
  return {
    width: Math.ceil(maxX + marginX),
    height: Math.ceil(maxY + marginY),
  };
}

/** Center a spaced grid on the canvas with symmetric margins (including chair envelopes). */
export function centerSpacedRoundTableGrid(
  positions: { x: number; y: number }[],
  tableSize: number,
  canvasWidth: number,
  canvasHeight: number,
  marginX = 120,
  marginTop = 120,
  marginBottom = marginTop,
): { x: number; y: number }[] {
  if (positions.length === 0) return positions;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of positions) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x + tableSize);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y + tableSize);
  }

  const gridW = maxX - minX;
  const gridH = maxY - minY;
  const targetX = marginX + Math.max(0, (canvasWidth - marginX * 2 - gridW) / 2);
  const targetY =
    marginTop + Math.max(0, (canvasHeight - marginTop - marginBottom - gridH) / 2);
  const dx = targetX - minX;
  const dy = targetY - minY;

  return positions.map((p) => ({
    x: Math.round(p.x + dx),
    y: Math.round(p.y + dy),
  }));
}

/**
 * Left-to-right row layout: seated neighbors use full chair-ring clearance;
 * plain furniture uses a walkable gap after any chair envelope.
 */
export function horizontalRowTopLefts(
  items: HorizontalRowItem[],
  originX: number,
  originY: number,
  chairSpanPx: number,
  cushionPx: number = TABLE_PAIR_CUSHION_PX,
): { x: number; y: number }[] {
  if (items.length === 0) return [];

  const positions: { x: number; y: number }[] = [];
  let x = originX;
  let prev: (HorizontalRowItem & { x: number }) | null = null;

  for (const item of items) {
    if (prev) {
      const prevStub = {
        width: prev.width,
        height: prev.height,
        meta: { seatCount: prev.seatCount },
      } as CanvasObject;
      const curStub = {
        width: item.width,
        height: item.height,
        meta: { seatCount: item.seatCount },
      } as CanvasObject;

      const minCenterDist =
        tableChairEnvelopeRadiusPx(prevStub, chairSpanPx, prev.seatCount) +
        tableChairEnvelopeRadiusPx(curStub, chairSpanPx, item.seatCount) +
        cushionPx;
      x = prev.x + prev.width / 2 + minCenterDist - item.width / 2;
    }

    const pos = { x: Math.round(x), y: originY };
    positions.push(pos);
    prev = { ...item, x: pos.x };
  }

  return positions;
}

/**
 * Top-to-bottom column layout: seated neighbors use chair-ring clearance;
 * plain furniture uses a walkable gap after the previous item's footprint.
 */
export function verticalTableColumnTopLefts(
  items: HorizontalRowItem[],
  originX: number,
  originY: number,
  chairSpanPx: number,
  cushionPx: number = TABLE_PAIR_CUSHION_PX,
): { x: number; y: number }[] {
  if (items.length === 0) return [];

  const positions: { x: number; y: number }[] = [];
  let y = originY;
  let prev: (HorizontalRowItem & { y: number }) | null = null;

  for (const item of items) {
    if (prev) {
      const prevStub = {
        width: prev.width,
        height: prev.height,
        meta: { seatCount: prev.seatCount },
      } as CanvasObject;
      const curStub = {
        width: item.width,
        height: item.height,
        meta: { seatCount: item.seatCount },
      } as CanvasObject;

      const minCenterDist =
        tableChairEnvelopeRadiusPx(prevStub, chairSpanPx, prev.seatCount) +
        tableChairEnvelopeRadiusPx(curStub, chairSpanPx, item.seatCount) +
        cushionPx;
      y = prev.y + prev.height / 2 + minCenterDist - item.height / 2;
    }

    const pos = { x: Math.round(originX), y: Math.round(y) };
    positions.push(pos);
    prev = { ...item, y: pos.y };
  }

  return positions;
}
