import type { CanvasObject } from "@/types/layout";
import { isTableLikeType } from "@/types/layout";

/** Minimum gap (px) between table edge and the nearest chair edge. */
export const CHAIR_RING_GAP_PX = 14;

/** Walkable gap (~1″) between furniture edges and chair rings on the floor plan. */
export const OBJECT_EDGE_CLEARANCE_PX = 28;

/** Walkable gap (px) between adjacent chair backs on the same table ring. */
export const CHAIR_TO_CHAIR_GAP_PX = 30;

/** Table-edge gap — small constant tuck; scales slightly for very wide chairs. */
export function chairRingGapPx(chairSpanPx: number): number {
  return Math.max(CHAIR_RING_GAP_PX, Math.round(chairSpanPx * 0.06));
}

export type ChairRingRadii = { rx: number; ry: number; round: boolean };

function isRoundishTable(table: Pick<CanvasObject, "type" | "width" | "height">): boolean {
  return table.type === "round_table" || Math.abs(table.width - table.height) < 8;
}

/** Long banquet tables (e.g. VIP head table) — ellipse rings pull seats onto the tabletop. */
const BANQUET_ASPECT_THRESHOLD = 2.5;

function isElongatedBanquet(table: Pick<CanvasObject, "width" | "height" | "type">): boolean {
  if (isRoundishTable(table)) return false;
  const ratio = table.width / table.height;
  return ratio >= BANQUET_ASPECT_THRESHOLD || ratio <= 1 / BANQUET_ASPECT_THRESHOLD;
}

/** Chair centers (relative to table center) along the sides of a long banquet rectangle. */
function banquetRectChairCenters(
  table: Pick<CanvasObject, "width" | "height">,
  count: number,
  chairSpanPx: number,
): { cx: number; cy: number }[] {
  const halfW = table.width / 2;
  const halfH = table.height / 2;
  const gap = chairRingGapPx(chairSpanPx);
  const halfChair = chairSpanPx / 2;
  const horizontal = table.width >= table.height;

  const outY = halfH + gap + halfChair;
  const outX = halfW + gap + halfChair;
  const inset = halfChair + gap;

  const centers: { cx: number; cy: number }[] = [];
  if (count <= 0) return centers;

  if (count === 1) {
    centers.push({ cx: 0, cy: horizontal ? -outY : -outX });
    return centers;
  }

  if (horizontal) {
    const alongLong = Math.max(0, count - 2);
    const topN = Math.ceil(alongLong / 2);
    const bottomN = alongLong - topN;
    const usableW = Math.max(0, table.width - 2 * inset);

    const placeRow = (n: number, y: number) => {
      if (n <= 0) return;
      for (let i = 0; i < n; i++) {
        const frac = (i + 1) / (n + 1);
        centers.push({ cx: -halfW + inset + usableW * frac, cy: y });
      }
    };

    placeRow(topN, -outY);
    placeRow(bottomN, outY);
    if (count >= 2) {
      centers.push({ cx: -outX, cy: 0 }, { cx: outX, cy: 0 });
    }
    return centers;
  }

  // Tall narrow banquet (vertical)
  const alongLong = Math.max(0, count - 2);
  const leftN = Math.ceil(alongLong / 2);
  const rightN = alongLong - leftN;
  const usableH = Math.max(0, table.height - 2 * inset);

  const placeCol = (n: number, x: number) => {
    if (n <= 0) return;
    for (let i = 0; i < n; i++) {
      const frac = (i + 1) / (n + 1);
      centers.push({ cx: x, cy: -halfH + inset + usableH * frac });
    }
  };

  placeCol(leftN, -outX);
  placeCol(rightN, outX);
  if (count >= 2) {
    centers.push({ cx: 0, cy: -outY }, { cx: 0, cy: outY });
  }
  return centers;
}

function maxBanquetEnvelopeRadius(
  table: Pick<CanvasObject, "width" | "height" | "type">,
  count: number,
  chairSpanPx: number,
): number {
  const centers = banquetRectChairCenters(table, count, chairSpanPx);
  if (centers.length === 0) return chairSpanPx / 2;
  let maxR = 0;
  for (const { cx, cy } of centers) {
    maxR = Math.max(maxR, Math.hypot(cx, cy));
  }
  return maxR + chairSpanPx / 2;
}

/**
 * Chair-ring radii from table center (px). Round tables use a circle; banquet rectangles
 * use an ellipse so long sides and short sides hug the table instead of one huge circle.
 */
export function chairRingRadiiPx(
  table: Pick<CanvasObject, "width" | "height" | "type">,
  chairCount: number,
  chairSpanPx: number,
): ChairRingRadii {
  const halfW = table.width / 2;
  const halfH = table.height / 2;
  const gap = chairRingGapPx(chairSpanPx);
  const halfChair = chairSpanPx / 2;

  const n = Math.max(1, Math.min(24, Math.round(chairCount)));
  const angular =
    n > 1 ? (chairSpanPx + CHAIR_TO_CHAIR_GAP_PX) / (2 * Math.sin(Math.PI / n)) : 0;

  if (isRoundishTable(table)) {
    const edge = Math.max(halfW, halfH) + gap + halfChair;
    const r = Math.max(edge, angular);
    return { rx: r, ry: r, round: true };
  }

  if (isElongatedBanquet(table)) {
    const env = maxBanquetEnvelopeRadius(table, n, chairSpanPx) - halfChair;
    return { rx: env, ry: env, round: false };
  }

  // Squarish banquet rectangles: hug each side.
  return {
    rx: halfW + gap + halfChair,
    ry: halfH + gap + halfChair,
    round: false,
  };
}

/**
 * Distance from table center to each chair center on a circular ring (legacy helper).
 * @deprecated Prefer `chairRingRadiiPx` — uses max(width,height) and over-pads rectangles.
 */
export function chairRingCenterRadiusPx(
  table: CanvasObject,
  chairCount: number,
  chairSpanPx: number,
): number {
  const { rx, ry } = chairRingRadiiPx(table, chairCount, chairSpanPx);
  return Math.max(rx, ry);
}

/** Furthest chair-center distance from table center — for table–table clearance. */
export function chairRingEnvelopeRadiusPx(
  table: Pick<CanvasObject, "width" | "height" | "type" | "meta">,
  chairSpanPx: number,
  seatCount?: number,
): number {
  const seats = seatCount ?? table.meta?.seatCount ?? 0;
  if (seats <= 0) {
    return Math.max(table.width, table.height) / 2 + OBJECT_EDGE_CLEARANCE_PX;
  }
  const n = Math.max(1, Math.min(24, Math.round(seats)));
  const ringTable: Pick<CanvasObject, "width" | "height" | "type"> = {
    width: table.width,
    height: table.height,
    type:
      table.type ??
      (Math.abs(table.width - table.height) < 8 ? "round_table" : "rectangular_table"),
  };
  if (isElongatedBanquet(ringTable)) {
    return maxBanquetEnvelopeRadius(ringTable, n, chairSpanPx);
  }
  const { rx, ry } = chairRingRadiiPx(ringTable, n, chairSpanPx);
  return Math.max(rx, ry) + chairSpanPx / 2;
}

/** Top-left positions for chairs evenly spaced around a table-like object. */
export function computeChairRingPositions(
  table: CanvasObject,
  count: number,
  chairWidth: number,
  chairHeight: number,
): { x: number; y: number }[] {
  if (!isTableLikeType(table.type) || count <= 0) return [];

  const tcx = table.x + table.width / 2;
  const tcy = table.y + table.height / 2;
  const ch = Math.max(chairWidth, chairHeight);

  const relativeCenters = isElongatedBanquet(table)
    ? banquetRectChairCenters(table, count, ch)
    : null;

  const positions: { x: number; y: number }[] = [];
  if (relativeCenters) {
    for (const { cx, cy } of relativeCenters) {
      positions.push({
        x: Math.max(0, tcx + cx - chairWidth / 2),
        y: Math.max(0, tcy + cy - chairHeight / 2),
      });
    }
    return positions;
  }

  const { rx, ry } = chairRingRadiiPx(table, count, ch);

  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2 - Math.PI / 2;
    const cx = tcx + rx * Math.cos(t);
    const cy = tcy + ry * Math.sin(t);
    positions.push({
      x: Math.max(0, cx - chairWidth / 2),
      y: Math.max(0, cy - chairHeight / 2),
    });
  }
  return positions;
}
