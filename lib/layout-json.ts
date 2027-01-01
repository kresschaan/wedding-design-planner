import { z } from "zod";
import { CANVAS_OBJECT_TYPES, VENUE_SETTINGS, type LayoutJsonDocument } from "@/types/layout";
import { CANVAS_PIXEL_BOUNDS } from "@/lib/canvas-size";

/** Upper bounds keep a corrupt or hostile payload from freezing the editor. */
export const MAX_LAYOUT_OBJECTS = 5000;
export const MAX_SEAT_COUNT = 999;
export const MAX_OBJECT_SIZE = 20_000;
export const MAX_GUEST_NAME_LENGTH = 300;
export const MAX_GUESTS_PER_TABLE = 1000;

const coordinate = z.number().min(-100_000).max(100_000);
const size = z.number().positive().max(MAX_OBJECT_SIZE);
const text = (max: number) => z.string().transform((value) => value.slice(0, max));

/** A malformed optional field is discarded on its own so the object it belongs to survives. */
const metaSchema = z.object({
  seatCount: z
    .number()
    .transform((n) => Math.min(MAX_SEAT_COUNT, Math.max(0, Math.round(n))))
    .optional()
    .catch(undefined),
  guestNames: z
    .array(text(MAX_GUEST_NAME_LENGTH))
    .transform((names) => names.slice(0, MAX_GUESTS_PER_TABLE))
    .optional()
    .catch(undefined),
  guestName: text(MAX_GUEST_NAME_LENGTH).optional().catch(undefined),
  notes: text(20_000).optional().catch(undefined),
  groupId: text(100).optional().catch(undefined),
  locked: z.boolean().optional().catch(undefined),
  chairRingForTableId: text(100).optional().catch(undefined),
});

/** Type and geometry must be valid; cosmetic fields fall back instead of losing the object. */
export const canvasObjectSchema = z.object({
  id: z.string().min(1).max(100),
  type: z.enum(CANVAS_OBJECT_TYPES),
  x: coordinate,
  y: coordinate,
  width: size,
  height: size,
  rotation: z.number().catch(0),
  label: text(2000).catch(""),
  color: text(100).catch("#cccccc"),
  meta: metaSchema.catch({}),
});

export const layoutDocumentSchema = z.object({
  version: z.literal(1),
  objects: z.array(canvasObjectSchema).max(MAX_LAYOUT_OBJECTS),
});

/** Everything the editor persists for one layout. Used for drafts and the local demo save. */
export const layoutSnapshotSchema = z.object({
  name: text(200),
  venueName: text(200),
  location: text(200),
  venueSetting: z.enum(VENUE_SETTINGS),
  canvasWidth: z.number().int().min(CANVAS_PIXEL_BOUNDS.min).max(CANVAS_PIXEL_BOUNDS.max),
  canvasHeight: z.number().int().min(CANVAS_PIXEL_BOUNDS.min).max(CANVAS_PIXEL_BOUNDS.max),
  document: layoutDocumentSchema,
});

export type LayoutSnapshot = z.infer<typeof layoutSnapshotSchema>;

export type ParsedLayout =
  | { ok: true; document: LayoutJsonDocument; droppedCount: number }
  /** The payload is not a version 1 layout. Callers must not treat it as an empty one. */
  | { ok: false };

const envelopeSchema = z.object({
  version: z.literal(1).default(1),
  objects: z.array(z.unknown()).max(MAX_LAYOUT_OBJECTS),
});

/**
 * Parses stored layout JSON. Objects that cannot be repaired are dropped and counted so the
 * caller can warn before a save makes the loss permanent.
 */
export function parseLayoutJson(raw: unknown): ParsedLayout {
  const envelope = envelopeSchema.safeParse(raw);
  if (!envelope.success) return { ok: false };

  const seen = new Set<string>();
  const objects: LayoutJsonDocument["objects"] = [];
  for (const candidate of envelope.data.objects) {
    const parsed = canvasObjectSchema.safeParse(candidate);
    if (!parsed.success) continue;
    const id = seen.has(parsed.data.id) ? crypto.randomUUID() : parsed.data.id;
    seen.add(id);
    objects.push({ ...parsed.data, id });
  }
  return {
    ok: true,
    document: { version: 1, objects },
    droppedCount: envelope.data.objects.length - objects.length,
  };
}
