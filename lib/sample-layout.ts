import type {
  CanvasObject,
  CanvasObjectMeta,
  CanvasObjectType,
  LayoutJsonDocument,
} from "@/types/layout";
import { chairRingSpanPxForVenue, chairLayoutSpanPxForVenue } from "@/lib/layout-chair-span";
import {
  fillSpacedRoundTableGrid,
  horizontalRowTopLefts,
  minCanvasForSpacedRoundTableGrid,
  spacedRoundTableTopLefts,
  tableChairEnvelopeRadiusPx,
  tablePairCushionPx,
  TEMPLATE_TABLE_PAIR_CUSHION_MIN_PX,
  uShapedTableRingBottomY,
  uShapedTableTopLefts,
  verticalTableColumnTopLefts,
} from "@/lib/reception-table-grid";
import { OBJECT_EDGE_CLEARANCE_PX } from "@/lib/chair-ring-layout";

const GOLD = "#fbbf24";
const WOOD = "#d4a574";
const LINEN = "#ffedd5";
const GREEN = "#86efac";
const SLATE = "#64748b";

export function emptyLayoutDocument(): LayoutJsonDocument {
  return { version: 1, objects: [] };
}

function obj(
  partial: Omit<CanvasObject, "id" | "meta"> & {
    id?: string;
    meta?: CanvasObjectMeta;
  },
): CanvasObject {
  return {
    id: partial.id ?? crypto.randomUUID(),
    ...partial,
    meta: partial.meta ?? {},
  };
}

/** Min clearance from canvas edge to guest-table chair envelopes in the ballroom sample. */
export const BALLROOM_SAMPLE_WALL_MARGIN_PX = 360;

/** Ballroom sample canvas — roomy floor plate so 3D walls sit well outside chair rings. */
export const BALLROOM_SAMPLE_CANVAS_WIDTH = 3600;
export const BALLROOM_SAMPLE_CANVAS_HEIGHT = 3200;

function centerOnCanvas(canvasW: number, width: number): number {
  return Math.round((canvasW - width) / 2);
}

/** Round guest tables in the ballroom sample. */
const BALLROOM_ROUND_TABLE_SIZE = 140;
const BALLROOM_ROUND_SEAT_COUNT = 6;
const BALLROOM_U_SIDE_COUNT = 2;
const BALLROOM_U_BOTTOM_COUNT = 3;
const BALLROOM_GUEST_GRID_COUNT = 9;
const BALLROOM_GUEST_GRID_COLUMNS = 3;

function ballroomDanceFloorRect(canvasW: number) {
  const danceW = 920;
  return {
    danceW,
    danceX: centerOnCanvas(canvasW, danceW),
    danceY: 320,
    danceH: 300,
  };
}

function ballroomGuestTablePositions(canvasW: number, canvasH: number) {
  const wall = BALLROOM_SAMPLE_WALL_MARGIN_PX;
  const serviceRowZoneH = 160;
  const { danceX, danceY, danceW, danceH } = ballroomDanceFloorRect(canvasW);
  const layoutChairSpan = chairLayoutSpanPxForVenue("ballroom");
  const roundTableSize = BALLROOM_ROUND_TABLE_SIZE;
  const seatCount = BALLROOM_ROUND_SEAT_COUNT;

  const uTablePositions = uShapedTableTopLefts({
    innerX: danceX,
    innerY: danceY,
    innerWidth: danceW,
    innerHeight: danceH,
    tableSize: roundTableSize,
    seatCount,
    sideCount: BALLROOM_U_SIDE_COUNT,
    bottomCount: BALLROOM_U_BOTTOM_COUNT,
    chairSpanPx: layoutChairSpan,
    cushionPx: TEMPLATE_TABLE_PAIR_CUSHION_MIN_PX,
  });

  const uBottomY = uShapedTableRingBottomY(
    uTablePositions,
    roundTableSize,
    seatCount,
    layoutChairSpan,
  );
  const guestMarginTop = uBottomY + OBJECT_EDGE_CLEARANCE_PX * 2;
  const guestMarginBottom = wall + serviceRowZoneH;
  const chairBelowTable =
    tableChairEnvelopeRadiusPx(
      {
        width: roundTableSize,
        height: roundTableSize,
        type: "round_table",
        meta: { seatCount },
      },
      layoutChairSpan,
      seatCount,
    ) -
    roundTableSize / 2;

  const guestGridPositions = fillSpacedRoundTableGrid({
    count: BALLROOM_GUEST_GRID_COUNT,
    columns: BALLROOM_GUEST_GRID_COLUMNS,
    tableSize: roundTableSize,
    seatCount,
    venue: "ballroom",
    chairSpanPx: layoutChairSpan,
    cushionPx: TEMPLATE_TABLE_PAIR_CUSHION_MIN_PX,
    regionX: wall,
    regionY: guestMarginTop,
    regionWidth: canvasW - wall * 2,
    regionHeight: canvasH - guestMarginTop - guestMarginBottom - chairBelowTable,
  });

  return {
    uTablePositions,
    guestGridPositions,
    roundTableSize,
    seatCount,
  };
}

/**
 * Sample ballroom reception: stage, dance floor, U-ring + guest round tables,
 * buffet, registration, and flow labels. Canvas is expanded with generous wall
 * margins so auto-chair rings clear the 3D room walls.
 */
export function getBccSampleLayoutObjects(): CanvasObject[] {
  const { width: canvasW, height: canvasH } = ballroomSampleCanvasSize();
  const wall = BALLROOM_SAMPLE_WALL_MARGIN_PX;

  const { uTablePositions, guestGridPositions, roundTableSize, seatCount } =
    ballroomGuestTablePositions(canvasW, canvasH);

  const serviceRowItemH = 56;
  const serviceRowY = canvasH - wall - serviceRowItemH;
  const ballroomChairSpan = chairRingSpanPxForVenue("ballroom");
  const ballroomCushion = tablePairCushionPx("ballroom");
  const serviceItems = [
    { width: 380, height: serviceRowItemH, seatCount: 8 },
    { width: 300, height: serviceRowItemH, seatCount: 4 },
    { width: 360, height: serviceRowItemH },
    { width: 400, height: serviceRowItemH },
  ];
  const servicePositions = horizontalRowTopLefts(
    serviceItems,
    0,
    serviceRowY,
    ballroomChairSpan,
    ballroomCushion,
  );
  const serviceRowWidth =
    servicePositions[servicePositions.length - 1]!.x + serviceItems[serviceItems.length - 1]!.width;
  const serviceRowShift = centerOnCanvas(canvasW, serviceRowWidth);
  const [vipPos, barPos, loungePos, boothPos] = servicePositions.map((p) => ({
    x: p.x + serviceRowShift,
    y: p.y,
  }));
  const { danceW, danceX } = ballroomDanceFloorRect(canvasW);
  const stageW = 500;
  const stageX = centerOnCanvas(canvasW, stageW);

  const headRowY = 96;
  const headRowItems = [
    { width: 300, height: 56 },
    { width: 140, height: 52 },
  ];
  const [buffetPos, dessertPos] = horizontalRowTopLefts(
    headRowItems,
    wall,
    headRowY,
    ballroomChairSpan,
    ballroomCushion,
  );

  const foyerColumnX = canvasW - wall - 200;
  const reservedY = 84;
  const reservedH = 72;
  const registrationH = 56;
  const registrationStub = {
    width: 200,
    height: registrationH,
    meta: { seatCount: 2 },
    type: "registration_table",
  } as CanvasObject;
  const registrationEnv = tableChairEnvelopeRadiusPx(registrationStub, ballroomChairSpan, 2);
  const foyerTablesY =
    reservedY + reservedH + OBJECT_EDGE_CLEARANCE_PX + registrationEnv - registrationH / 2;
  const [registrationPos, giftPos] = verticalTableColumnTopLefts(
    [
      { width: 200, height: registrationH, seatCount: 2 },
      { width: 200, height: 52 },
    ],
    foyerColumnX,
    foyerTablesY,
    ballroomChairSpan,
    ballroomCushion,
  );

  return [
    obj({
      type: "text_label",
      x: wall,
      y: 16,
      width: canvasW - wall * 2,
      height: 40,
      rotation: 0,
      label: "Grand ballroom — sample floor plan (drag items to match your venue)",
      color: "#3d3a36",
      meta: {},
    }),
    obj({
      type: "buffet_table",
      x: buffetPos.x,
      y: buffetPos.y,
      width: 300,
      height: 56,
      rotation: 0,
      label: "Buffet line",
      color: WOOD,
      meta: { notes: "Regional cold & warm stations — lechon carving optional" },
    }),
    obj({
      type: "dessert_table",
      x: dessertPos.x,
      y: dessertPos.y,
      width: 140,
      height: 52,
      rotation: 0,
      label: "Dessert",
      color: LINEN,
    }),
    obj({
      type: "stage",
      x: stageX,
      y: 88,
      width: stageW,
      height: 92,
      rotation: 0,
      label: "Stage & backdrop",
      color: SLATE,
      meta: { notes: "Garden-view side — evergreen and fern backdrop" },
    }),
    obj({
      type: "projector_screen",
      x: centerOnCanvas(canvasW, 300),
      y: 108,
      width: 300,
      height: 34,
      rotation: 0,
      label: "Screen",
      color: "#222",
    }),
    obj({
      type: "reserved_area",
      x: foyerColumnX,
      y: reservedY,
      width: 200,
      height: reservedH,
      rotation: 0,
      label: "Reserved cordon",
      color: "#c9b8a0",
      meta: { notes: "Cool evening air — shawls basket by the door" },
    }),
    obj({
      type: "registration_table",
      x: registrationPos.x,
      y: registrationPos.y,
      width: 200,
      height: 56,
      rotation: 0,
      label: "Registration",
      color: LINEN,
      meta: { seatCount: 2 },
    }),
    obj({
      type: "gift_table",
      x: giftPos.x,
      y: giftPos.y,
      width: 200,
      height: 52,
      rotation: 0,
      label: "Gifts",
      color: LINEN,
    }),
    obj({
      type: "ceremony_arch",
      x: wall,
      y: 236,
      width: 160,
      height: 72,
      rotation: 0,
      label: "Feature florals",
      color: GREEN,
    }),
    obj({
      type: "speaker",
      x: stageX + 20,
      y: 198,
      width: 40,
      height: 40,
      rotation: 0,
      label: "L",
      color: "#333",
    }),
    obj({
      type: "speaker",
      x: stageX + stageW - 60,
      y: 198,
      width: 40,
      height: 40,
      rotation: 0,
      label: "R",
      color: "#333",
    }),
    obj({
      type: "sweetheart_table",
      x: centerOnCanvas(canvasW, 128),
      y: 232,
      width: 128,
      height: 56,
      rotation: 0,
      label: "Sweetheart",
      color: GOLD,
      meta: { seatCount: 2, guestNames: ["Couple"] },
    }),
    obj({
      type: "dance_floor",
      x: danceX,
      y: 320,
      width: danceW,
      height: 300,
      rotation: 0,
      label: "Dance floor",
      color: "#d8cfc0",
      meta: {},
    }),
    obj({
      type: "aisle",
      x: danceX - 68,
      y: 352,
      width: 48,
      height: 260,
      rotation: 0,
      label: "Side aisle",
      color: "#e8e2d8",
    }),
    ...uTablePositions.map((pos, i) =>
      obj({
        type: "round_table",
        x: pos.x,
        y: pos.y,
        width: roundTableSize,
        height: roundTableSize,
        rotation: 0,
        label: `Ring ${i + 1}`,
        color: LINEN,
        meta: { seatCount, guestNames: [] },
      }),
    ),
    ...guestGridPositions.map((pos, i) =>
      obj({
        type: "round_table",
        x: pos.x,
        y: pos.y,
        width: roundTableSize,
        height: roundTableSize,
        rotation: 0,
        label: `Table ${i + 1}`,
        color: LINEN,
        meta: { seatCount, guestNames: [] },
      }),
    ),
    obj({
      type: "rectangular_table",
      x: vipPos.x,
      y: vipPos.y,
      width: 380,
      height: 56,
      rotation: 0,
      label: "VIP family",
      color: LINEN,
      meta: { seatCount: 8, guestNames: [] },
    }),
    obj({
      type: "bar_area",
      x: barPos.x,
      y: barPos.y,
      width: 300,
      height: 56,
      rotation: 0,
      label: "Bar",
      color: WOOD,
      meta: { seatCount: 4 },
    }),
    obj({
      type: "lounge_sofa",
      x: loungePos.x,
      y: loungePos.y,
      width: 360,
      height: 56,
      rotation: 0,
      label: "Lounge",
      color: "#6d5b4c",
    }),
    obj({
      type: "photo_booth",
      x: boothPos.x,
      y: boothPos.y,
      width: 400,
      height: 56,
      rotation: 0,
      label: "Photo booth",
      color: "#6a5acd",
    }),
    obj({
      type: "entrance",
      x: centerOnCanvas(canvasW, 128),
      y: 640,
      width: 128,
      height: 48,
      rotation: 0,
      label: "Entrance",
      color: GREEN,
    }),
    obj({
      type: "exit",
      x: centerOnCanvas(canvasW, 128) + 300,
      y: 640,
      width: 128,
      height: 48,
      rotation: 0,
      label: "Exit (lawn)",
      color: GREEN,
    }),
    obj({
      type: "flower_stand",
      x: danceX - 52,
      y: 420,
      width: 36,
      height: 36,
      rotation: 0,
      label: "",
      color: GREEN,
    }),
    obj({
      type: "flower_stand",
      x: danceX + danceW + 16,
      y: 420,
      width: 36,
      height: 36,
      rotation: 0,
      label: "",
      color: GREEN,
    }),
    obj({
      type: "plant_decor",
      x: centerOnCanvas(canvasW, 32),
      y: 620,
      width: 32,
      height: 32,
      rotation: 0,
      label: "",
      color: GREEN,
    }),
  ];
}

export function bccSampleDocument(): LayoutJsonDocument {
  return {
    version: 1,
    objects: getBccSampleLayoutObjects(),
  };
}

/** Canvas dimensions that fit `getBccSampleLayoutObjects()` with generous wall margins. */
export function ballroomSampleCanvasSize(): { width: number; height: number } {
  const wall = BALLROOM_SAMPLE_WALL_MARGIN_PX;
  const canvasW = BALLROOM_SAMPLE_CANVAS_WIDTH;
  const canvasH = BALLROOM_SAMPLE_CANVAS_HEIGHT;
  const serviceRowZoneH = 160;
  const { uTablePositions } = ballroomGuestTablePositions(canvasW, canvasH);
  const layoutChairSpan = chairLayoutSpanPxForVenue("ballroom");
  const roundTableSize = BALLROOM_ROUND_TABLE_SIZE;
  const seatCount = BALLROOM_ROUND_SEAT_COUNT;
  const uBottomY = uShapedTableRingBottomY(
    uTablePositions,
    roundTableSize,
    seatCount,
    layoutChairSpan,
  );
  const guestMarginTop = uBottomY + OBJECT_EDGE_CLEARANCE_PX * 2;
  const guestMin = minCanvasForSpacedRoundTableGrid(
    {
      count: BALLROOM_GUEST_GRID_COUNT,
      columns: BALLROOM_GUEST_GRID_COLUMNS,
      tableSize: roundTableSize,
      seatCount,
      venue: "ballroom",
      chairSpanPx: layoutChairSpan,
      cushionPx: TEMPLATE_TABLE_PAIR_CUSHION_MIN_PX,
    },
    wall,
    guestMarginTop,
  );
  return {
    width: Math.max(BALLROOM_SAMPLE_CANVAS_WIDTH, guestMin.width),
    height: Math.max(BALLROOM_SAMPLE_CANVAS_HEIGHT, guestMin.height + wall + serviceRowZoneH),
  };
}

/**
 * Cathedral ceremony starter: a central altar with a focal arch / retablo,
 * rows of pews facing the altar down a center aisle, and the narthex doors at
 * the back. (Front of the nave = small y; entrance = large y.)
 */
export function getChurchSampleLayoutObjects(): CanvasObject[] {
  const objects: CanvasObject[] = [
    obj({
      type: "text_label",
      x: 200,
      y: 22,
      width: 500,
      height: 40,
      rotation: 0,
      label: "Cathedral ceremony — altar at front, pews face the altar (drag to fit your nave)",
      color: "#2e2a26",
      meta: {},
    }),
    // Focal arch / retablo behind the altar.
    obj({
      type: "ceremony_arch",
      x: 320,
      y: 64,
      width: 260,
      height: 96,
      rotation: 0,
      label: "Sanctuary arch",
      color: GREEN,
    }),
    // The altar itself, centered, facing the congregation.
    obj({
      type: "altar",
      x: 330,
      y: 180,
      width: 240,
      height: 96,
      rotation: 0,
      label: "Altar",
      color: "#f6f1e8",
    }),
    // Flowers flanking the altar.
    obj({
      type: "flower_stand",
      x: 250,
      y: 196,
      width: 40,
      height: 40,
      rotation: 0,
      label: "",
      color: GREEN,
    }),
    obj({
      type: "flower_stand",
      x: 620,
      y: 196,
      width: 40,
      height: 40,
      rotation: 0,
      label: "",
      color: GREEN,
    }),
    // Center aisle running from the sanctuary to the doors.
    obj({
      type: "aisle",
      x: 410,
      y: 320,
      width: 80,
      height: 900,
      rotation: 0,
      label: "Center aisle",
      color: "#e8e2d8",
    }),
  ];

  // Rows of pews on each side, all facing the altar (rotation 180°), filling
  // the nave from the sanctuary down to the narthex doors.
  const pewRows = 11;
  const pewStartY = 336;
  const pewStepY = 76;
  for (let r = 0; r < pewRows; r++) {
    const y = pewStartY + r * pewStepY;
    objects.push(
      obj({
        type: "church_pew",
        x: 70,
        y,
        width: 300,
        height: 34,
        rotation: 180,
        label: r === 0 ? "Pews — left" : "",
        color: WOOD,
      }),
      obj({
        type: "church_pew",
        x: 530,
        y,
        width: 300,
        height: 34,
        rotation: 180,
        label: r === 0 ? "Pews — right" : "",
        color: WOOD,
      }),
    );
  }

  objects.push(
    obj({
      type: "entrance",
      x: 360,
      y: 1184,
      width: 180,
      height: 44,
      rotation: 0,
      label: "Narthex / main doors",
      color: GREEN,
    }),
  );

  return objects;
}

export function churchSampleDocument(): LayoutJsonDocument {
  return { version: 1, objects: getChurchSampleLayoutObjects() };
}

/**
 * Garden / tented reception starter (2040×1400 canvas).
 * Stage & dance centered; guest rounds, arbor/arch, tent, and service row spaced with real chair clearance.
 */
export function getGardenSampleLayoutObjects(): CanvasObject[] {
  const roundTableSize = 140;
  const roundSeatCount = 6;
  const leftGuestTables = spacedRoundTableTopLefts({
    count: 2,
    columns: 1,
    originX: 120,
    originY: 300,
    tableSize: roundTableSize,
    seatCount: roundSeatCount,
    venue: "outdoor_garden",
  });
  const rightGuestTables = spacedRoundTableTopLefts({
    count: 2,
    columns: 1,
    originX: 2040 - 120 - roundTableSize,
    originY: 360,
    tableSize: roundTableSize,
    seatCount: roundSeatCount,
    venue: "outdoor_garden",
  });

  return [
    obj({
      type: "text_label",
      x: 80,
      y: 12,
      width: 1880,
      height: 30,
      rotation: 0,
      label:
        "Garden reception — centered screen & speakers · lawn dance floor · tent dining (resize as needed)",
      color: "#2e2a26",
      meta: {},
    }),
    obj({
      type: "stage",
      x: 650,
      y: 114,
      width: 740,
      height: 92,
      rotation: 0,
      label: "Outdoor stage / AV deck",
      color: SLATE,
      meta: { notes: "Weather-rated deck — screen & PA face the dance floor" },
    }),
    obj({
      type: "projector_screen",
      x: 870,
      y: 134,
      width: 300,
      height: 36,
      rotation: 0,
      label: "LED / projection screen",
      color: "#1e293b",
    }),
    obj({
      type: "speaker",
      x: 814,
      y: 150,
      width: 44,
      height: 44,
      rotation: 0,
      label: "L",
      color: "#334155",
    }),
    obj({
      type: "speaker",
      x: 1182,
      y: 150,
      width: 44,
      height: 44,
      rotation: 0,
      label: "R",
      color: "#334155",
    }),
    obj({
      type: "dance_floor",
      x: 600,
      y: 252,
      width: 840,
      height: 320,
      rotation: 0,
      label: "Lawn dance floor",
      color: "#d8cfc0",
      meta: { notes: "Faces the screen & band — uplighting optional" },
    }),
    obj({
      type: "sweetheart_table",
      x: 920,
      y: 624,
      width: 200,
      height: 104,
      rotation: 0,
      label: "Sweetheart",
      color: GOLD,
      meta: { seatCount: 2, guestNames: ["Couple"] },
    }),
    obj({
      type: "garden_arbor",
      x: 1860,
      y: 108,
      width: 160,
      height: 128,
      rotation: 0,
      label: "Garden arbor",
      color: "#86efac",
    }),
    obj({
      type: "ceremony_arch",
      x: 1860,
      y: 256,
      width: 160,
      height: 72,
      rotation: 0,
      label: "Photo / vow arch",
      color: GREEN,
    }),
    ...leftGuestTables.map((pos, i) =>
      obj({
        type: "round_table",
        x: pos.x,
        y: pos.y,
        width: roundTableSize,
        height: roundTableSize,
        rotation: 0,
        label: `Guest ${i + 1}`,
        color: LINEN,
        meta: { seatCount: roundSeatCount, guestNames: [] },
      }),
    ),
    ...rightGuestTables.map((pos, i) =>
      obj({
        type: "round_table",
        x: pos.x,
        y: pos.y,
        width: roundTableSize,
        height: roundTableSize,
        rotation: 0,
        label: `Guest ${i + 3}`,
        color: LINEN,
        meta: { seatCount: roundSeatCount, guestNames: [] },
      }),
    ),
    obj({
      type: "outdoor_tent",
      x: 820,
      y: 980,
      width: 280,
      height: 180,
      rotation: 0,
      label: "Tent",
      color: "#fef3c7",
      meta: { notes: "Sailcloth / frame tent — buffet & seated dinner" },
    }),
    obj({
      type: "buffet_table",
      x: 120,
      y: 1224,
      width: 200,
      height: 56,
      rotation: 0,
      label: "Buffet",
      color: WOOD,
      meta: { notes: "Cold & warm stations — clear gap under tent canopy" },
    }),
    obj({
      type: "bar_area",
      x: 460,
      y: 1216,
      width: 140,
      height: 64,
      rotation: 0,
      label: "Bar",
      color: WOOD,
    }),
    obj({
      type: "dessert_table",
      x: 740,
      y: 1232,
      width: 120,
      height: 48,
      rotation: 0,
      label: "Dessert",
      color: LINEN,
    }),
    obj({
      type: "plant_decor",
      x: 500,
      y: 146,
      width: 44,
      height: 44,
      rotation: 0,
      label: "",
      color: GREEN,
    }),
    obj({
      type: "plant_decor",
      x: 1460,
      y: 146,
      width: 44,
      height: 44,
      rotation: 0,
      label: "",
      color: GREEN,
    }),
    obj({
      type: "flower_stand",
      x: 712,
      y: 136,
      width: 40,
      height: 40,
      rotation: 0,
      label: "",
      color: GREEN,
    }),
    obj({
      type: "flower_stand",
      x: 1288,
      y: 136,
      width: 40,
      height: 40,
      rotation: 0,
      label: "",
      color: GREEN,
    }),
    obj({
      type: "entrance",
      x: 940,
      y: 1328,
      width: 72,
      height: 40,
      rotation: 0,
      label: "Garden entrance",
      color: GREEN,
    }),
    obj({
      type: "reserved_area",
      x: 36,
      y: 48,
      width: 576,
      height: 48,
      rotation: 0,
      label: "Vendor / generator / catering truck",
      color: "#c9b8a0",
      meta: {
        notes:
          "Service parking — stops at x≈612 so it does not overlap the stage deck (starts x=650)",
      },
    }),
  ];
}

export function gardenSampleDocument(): LayoutJsonDocument {
  return { version: 1, objects: getGardenSampleLayoutObjects() };
}

export const DEFAULT_CANVAS_WIDTH = 1760;
export const DEFAULT_CANVAS_HEIGHT = 1560;

export function defaultObjectForType(type: CanvasObjectType): Omit<CanvasObject, "id"> {
  const defaults: Record<CanvasObjectType, { w: number; h: number; color: string; label: string }> =
    {
      round_table: { w: 140, h: 140, color: LINEN, label: "Round table" },
      rectangular_table: { w: 160, h: 72, color: LINEN, label: "Banquet table" },
      chair: {
        w: chairRingSpanPxForVenue("ballroom"),
        h: chairRingSpanPxForVenue("ballroom"),
        color: WOOD,
        label: "",
      },
      sweetheart_table: { w: 200, h: 104, color: GOLD, label: "Sweetheart" },
      stage: { w: 320, h: 96, color: SLATE, label: "Stage" },
      dance_floor: { w: 240, h: 200, color: "#d8cfc0", label: "Dance floor" },
      entrance: { w: 72, h: 40, color: GREEN, label: "Entrance" },
      exit: { w: 72, h: 40, color: GREEN, label: "Exit" },
      buffet_table: { w: 200, h: 56, color: WOOD, label: "Buffet" },
      dessert_table: { w: 120, h: 48, color: LINEN, label: "Dessert" },
      registration_table: { w: 140, h: 56, color: LINEN, label: "Registration" },
      photo_booth: { w: 100, h: 72, color: "#c4b5fd", label: "Photo booth" },
      aisle: { w: 48, h: 200, color: "#e8e2d8", label: "Aisle" },
      ceremony_arch: { w: 140, h: 64, color: GREEN, label: "Arch" },
      flower_stand: { w: 32, h: 32, color: GREEN, label: "" },
      speaker: { w: 36, h: 36, color: "#94a3b8", label: "Speaker" },
      projector_screen: { w: 220, h: 28, color: "#cbd5e1", label: "Screen" },
      bar_area: { w: 140, h: 64, color: WOOD, label: "Bar" },
      gift_table: { w: 96, h: 48, color: LINEN, label: "Gifts" },
      lounge_sofa: { w: 180, h: 64, color: "#c4b5fd", label: "Lounge" },
      plant_decor: { w: 32, h: 32, color: GREEN, label: "" },
      reserved_area: { w: 160, h: 72, color: "#c9b8a0", label: "Reserved" },
      church_pew: { w: 240, h: 28, color: WOOD, label: "Pew" },
      altar: { w: 220, h: 90, color: "#f6f1e8", label: "Altar" },
      outdoor_tent: { w: 280, h: 180, color: "#fef3c7", label: "Tent" },
      garden_arbor: { w: 120, h: 96, color: "#86efac", label: "Arbor" },
      text_label: { w: 200, h: 28, color: "#38bdf8", label: "Label" },
    };
  const d = defaults[type];
  return {
    type,
    x: 120,
    y: 120,
    width: d.w,
    height: d.h,
    rotation: 0,
    label: d.label,
    color: d.color,
    meta:
      type === "round_table" || type === "rectangular_table"
        ? { seatCount: 6, guestNames: [] }
        : type === "sweetheart_table"
          ? { seatCount: 2, guestNames: [] }
          : {},
  };
}
