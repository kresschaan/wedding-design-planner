import type { CanvasObject, VenueSetting } from "@/types/layout";
import {
  LAYOUT_SCENE_METERS_PER_PX,
  layoutObjectCenterXZ,
} from "@/lib/layout-3d/scene-from-layout";
import { getVenueTheme } from "@/lib/layout-3d/venue-theme";
import {
  getModelAsset,
  modelWorldFootprintXZ,
} from "@/lib/layout-3d/model-registry";

/** Procedural cross-back chair footprint (meters) — matches `CrossbackChair` / sweetheart seats. */
export const CROSSBACK_CHAIR_FOOTPRINT_M = 0.52;

/** Extra layout padding for wide GLB banquet chairs (backs extend past the seat circle). */
const BANQUET_LAYOUT_SPAN_FACTOR = 1.12;

/** Real-world chair footprint (meters) for 3D rendering, per venue style. */
export function chairWorldFootprintMetersForVenue(venue: VenueSetting): { fx: number; fz: number } {
  if (getVenueTheme(venue).chairStyle === "crossback") {
    return { fx: CROSSBACK_CHAIR_FOOTPRINT_M, fz: CROSSBACK_CHAIR_FOOTPRINT_M };
  }
  const asset = getModelAsset("chair");
  const w = asset ? modelWorldFootprintXZ(asset) : 0.5;
  return { fx: w, fz: w };
}

/** Ballroom / upholstered GLB default. */
export function chairWorldFootprintMeters(): { fx: number; fz: number } {
  return chairWorldFootprintMetersForVenue("ballroom");
}

/**
 * Chair span in canvas pixels for ring layout, table spacing, and slot snaps.
 * Garden cross-backs are ~0.52 m; ballroom banquet GLBs are wider after seat alignment.
 */
export function chairSpanPxForVenue(
  venue: VenueSetting,
  mpp: number = LAYOUT_SCENE_METERS_PER_PX,
): number {
  const chairWorldW = chairWorldFootprintMetersForVenue(venue).fx;
  const minPx = 28;
  return Math.max(minPx, Math.round(chairWorldW / mpp));
}

/**
 * Conservative span for table–table clearance when 3D GLB backs extend past the seat.
 * Prefer `chairRingSpanPxForVenue` for 2D rings and floor-plan chair placement.
 */
export function chairLayoutSpanPxForVenue(
  venue: VenueSetting,
  mpp: number = LAYOUT_SCENE_METERS_PER_PX,
): number {
  const base = chairSpanPxForVenue(venue, mpp);
  if (getVenueTheme(venue).chairStyle === "upholstered") {
    return Math.max(base, Math.round(base * BANQUET_LAYOUT_SPAN_FACTOR));
  }
  return base;
}

/** Readable seat size for 2D floor-plan rings (guides, snap slots, “Ring chairs”). */
const FLOOR_PLAN_BANQUET_CHAIR_SPAN_PX = 44;

/**
 * Compact chair span for 2D ring layout — banquet GLBs are scaled for 3D, not the plan view.
 */
export function chairRingSpanPxForVenue(
  venue: VenueSetting,
  mpp: number = LAYOUT_SCENE_METERS_PER_PX,
): number {
  if (getVenueTheme(venue).chairStyle === "crossback") {
    return Math.min(chairSpanPxForVenue(venue, mpp), 56);
  }
  return FLOOR_PLAN_BANQUET_CHAIR_SPAN_PX;
}

/** Ballroom default span (legacy callers). */
export function chairSpanPxForLayout(mpp: number = LAYOUT_SCENE_METERS_PER_PX): number {
  return chairSpanPxForVenue("ballroom", mpp);
}

/**
 * Yaw (radians) so a chair faces its table. Renderers add π (GLB yawOffset /
 * cross-back convention), so this includes π to cancel out and face inward.
 */
export function chairFacingYawRad(
  chair: CanvasObject,
  table: CanvasObject,
  canvasW: number,
  canvasH: number,
): number {
  const [tcx, tcz] = layoutObjectCenterXZ(table, canvasW, canvasH);
  const [cx, cz] = layoutObjectCenterXZ(chair, canvasW, canvasH);
  return Math.atan2(tcx - cx, tcz - cz) + Math.PI;
}
