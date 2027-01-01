import type { CanvasObject, VenueSetting } from "@/types/layout";
import { computeChairRingPositions } from "@/lib/chair-ring-layout";
import { chairFacingYawRad, chairRingSpanPxForVenue } from "@/lib/layout-chair-span";
import { defaultObjectForType } from "@/lib/sample-layout";

/** Chair objects placed around a table, each rotated to face it and linked back to it. */
export function buildChairRing(
  table: CanvasObject,
  count: number,
  venue: VenueSetting,
  canvas: { width: number; height: number },
  groupId: string,
): CanvasObject[] {
  const chairBase = defaultObjectForType("chair");
  const span = chairRingSpanPxForVenue(venue);
  return computeChairRingPositions(table, count, span, span).map((p) => {
    const chair: CanvasObject = {
      ...chairBase,
      id: crypto.randomUUID(),
      x: Math.round(p.x),
      y: Math.round(p.y),
      width: span,
      height: span,
      color: table.color || chairBase.color,
      meta: { ...chairBase.meta, groupId, chairRingForTableId: table.id },
    };
    const facing = chairFacingYawRad(chair, table, canvas.width, canvas.height);
    return { ...chair, rotation: Math.round((facing * 180) / Math.PI) };
  });
}
