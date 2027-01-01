import { buildChairRing } from "@/lib/chair-ring-objects";
import type { LayoutSnapshot } from "@/lib/layout-json";
import { defaultObjectForType } from "@/lib/sample-layout";
import type { CanvasObject, CanvasObjectType } from "@/types/layout";

const CANVAS = { width: 1720, height: 1200 };
const CENTER_X = CANVAS.width / 2;
const SEATS = 6;

/** Invented names. The demo must never contain real guest data. */
const GUEST_TABLES: { cx: number; cy: number; guests: string[] }[] = [
  { cx: 260, cy: 480, guests: ["Avery Lake", "Rowan Hill", "Jules Meadow", "Kit Harbor"] },
  { cx: 260, cy: 800, guests: ["Sage Rivers", "Emery Stone", "Quinn Marsh"] },
  { cx: 560, cy: 900, guests: ["Robin Vale", "Marlow Finch", "Ellis Grove", "Wren Brook"] },
  { cx: CENTER_X, cy: 900, guests: ["Harper Field", "Linden Frost"] },
  { cx: 1160, cy: 900, guests: ["Reese Orchard", "Blair Summit", "Hollis Reed"] },
  { cx: 1460, cy: 800, guests: ["Arden Birch", "Tatum Shore", "Lane Willow"] },
  { cx: 1460, cy: 480, guests: ["Shiloh Glen", "Morgan Cliff"] },
];

function place(
  type: CanvasObjectType,
  cx: number,
  y: number,
  overrides: Partial<CanvasObject> = {},
): CanvasObject {
  const object = { ...defaultObjectForType(type), ...overrides, id: crypto.randomUUID(), y };
  return { ...object, x: Math.round(cx - object.width / 2) };
}

/** A small fictional reception used by the public demo. */
export function createDemoSnapshot(): LayoutSnapshot {
  const tables = GUEST_TABLES.flatMap(({ cx, cy, guests }, index) => {
    const groupId = crypto.randomUUID();
    const table = place("round_table", cx, cy - 70, {
      label: `Table ${index + 1}`,
      meta: { seatCount: SEATS, guestNames: guests, groupId },
    });
    return [table, ...buildChairRing(table, SEATS, "ballroom", CANVAS, groupId)];
  });

  return {
    name: "Demo reception",
    venueName: "Example Hall",
    location: "Sample City",
    venueSetting: "ballroom",
    canvasWidth: CANVAS.width,
    canvasHeight: CANVAS.height,
    document: {
      version: 1,
      objects: [
        place("stage", CENTER_X, 40, { width: 480 }),
        place("buffet_table", 260, 60, { width: 280 }),
        place("dessert_table", 260, 200),
        place("bar_area", 1460, 60, { width: 260 }),
        place("gift_table", 1460, 200),
        place("sweetheart_table", CENTER_X, 220, {
          width: 160,
          height: 80,
          meta: { seatCount: 2, guestNames: ["Partner One", "Partner Two"] },
        }),
        place("dance_floor", CENTER_X, 420, { width: 560, height: 260 }),
        place("plant_decor", 540, 60, { width: 48, height: 48 }),
        place("plant_decor", 1180, 60, { width: 48, height: 48 }),
        place("lounge_sofa", 560, 300),
        place("photo_booth", 1160, 300, { width: 120 }),
        ...tables,
        place("entrance", CENTER_X, 1040, { width: 120 }),
      ],
    },
  };
}
