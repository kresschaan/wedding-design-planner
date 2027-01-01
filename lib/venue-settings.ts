import type { LayoutJsonDocument } from "@/types/layout";
import type { VenueSetting } from "@/types/layout";
import {
  ballroomSampleCanvasSize,
  bccSampleDocument,
  churchSampleDocument,
  emptyLayoutDocument,
  gardenSampleDocument,
} from "@/lib/sample-layout";

export const VENUE_PRESET_LABELS: Record<
  VenueSetting,
  { title: string; description: string; defaultVenueName: string; defaultLocation: string }
> = {
  ballroom: {
    title: "Ballroom / reception",
    description: "Indoor dinner dance, stage, buffet, and guest tables.",
    defaultVenueName: "Grand ballroom",
    defaultLocation: "City venue",
  },
  church: {
    title: "Church / ceremony",
    description: "Nave, aisle, arch, and seating for the service.",
    defaultVenueName: "Parish church",
    defaultLocation: "Sanctuary",
  },
  outdoor_garden: {
    title: "Outdoor / garden",
    description: "Lawn, tent, arbor, and open-air reception flow.",
    defaultVenueName: "Garden estate",
    defaultLocation: "Outdoor lawn",
  },
};

export const VENUE_DEFAULT_CANVAS: Record<VenueSetting, { width: number; height: number }> = {
  ballroom: ballroomSampleCanvasSize(),
  church: { width: 900, height: 1300 },
  outdoor_garden: { width: 2040, height: 1400 },
};

export function initialLayoutDocumentForVenue(
  venue: VenueSetting,
  useTemplate: boolean,
): LayoutJsonDocument {
  if (!useTemplate) return emptyLayoutDocument();
  switch (venue) {
    case "ballroom":
      return bccSampleDocument();
    case "church":
      return churchSampleDocument();
    case "outdoor_garden":
      return gardenSampleDocument();
    default:
      return emptyLayoutDocument();
  }
}

export function parseVenueSetting(raw: unknown): VenueSetting {
  if (raw === "church" || raw === "outdoor_garden" || raw === "ballroom") {
    return raw;
  }
  return "ballroom";
}

/** Pixel bounds for layout page width/height (editor + dashboard). */
export const CANVAS_PIXEL_BOUNDS = { min: 400, max: 5600 } as const;

export function clampCanvasDimension(n: number, fallback: number): number {
  const x = Number.isFinite(n) ? Math.round(n) : fallback;
  return Math.min(CANVAS_PIXEL_BOUNDS.max, Math.max(CANVAS_PIXEL_BOUNDS.min, x));
}

export type CanvasPageSizeValidation =
  | { ok: true; width: number; height: number }
  | { ok: false; title: string; description?: string };

/** Strict validation for forms (no silent clamp). Use before create / save. */
export function validateCanvasPageSize(width: unknown, height: unknown): CanvasPageSizeValidation {
  const w = typeof width === "number" ? width : Number(width);
  const h = typeof height === "number" ? height : Number(height);
  if (!Number.isFinite(w) || !Number.isFinite(h)) {
    return {
      ok: false,
      title: "Invalid page size",
      description: "Width and height must be numbers in pixels.",
    };
  }
  const wi = Math.round(w);
  const hi = Math.round(h);
  const { min, max } = CANVAS_PIXEL_BOUNDS;
  if (wi < min || wi > max || hi < min || hi > max) {
    return {
      ok: false,
      title: "Page size out of range",
      description: `Each side must be between ${min} and ${max} pixels.`,
    };
  }
  return { ok: true, width: wi, height: hi };
}
