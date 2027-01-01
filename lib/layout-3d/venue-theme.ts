import type { VenueSetting } from "@/types/layout";

export type ChairStyle = "upholstered" | "crossback";

/**
 * Per-venue look & feel for the 3D viewer's furniture. Lets the same layout
 * objects (chairs, tables, pews) render with venue-appropriate materials so a
 * garden plan reads rustic/natural, a church reads ceremonial, and a ballroom
 * reads formal — without changing the underlying layout data.
 */
export interface VenueTheme {
  /** How chairs (placed, auto-ring, sweetheart) are rendered. */
  chairStyle: ChairStyle;
  /** Upholstery tint for the GLB chair (upholstered style). */
  chairUpholsteryHex: string;
  /** Crossback chair wood + seat tones (garden style). */
  chairWoodHex: string;
  chairSeatHex: string;
  /** Draped table linen + tabletop tones. */
  linenHex: string;
  tabletopHex: string;
  /** Default accent (runner / trim) used when an object has no explicit color. */
  accentHex: string;
  /** When true, rectangular / banquet tables render as exposed natural-wood farm tables. */
  woodFarmTables: boolean;
  /** Shared wood tone for pews and farm-table timber. */
  woodHex: string;
}

const BALLROOM_THEME: VenueTheme = {
  chairStyle: "upholstered",
  chairUpholsteryHex: "#f1efe9",
  chairWoodHex: "#b08a5a",
  chairSeatHex: "#efe7d6",
  linenHex: "#f3ecdd",
  tabletopHex: "#fbf7ee",
  accentHex: "#caa15a",
  woodFarmTables: false,
  woodHex: "#6e553a",
};

const CHURCH_THEME: VenueTheme = {
  chairStyle: "upholstered",
  chairUpholsteryHex: "#f6f2ea",
  chairWoodHex: "#a98a64",
  chairSeatHex: "#efe7d6",
  linenHex: "#f6f1e8",
  tabletopHex: "#fbf7ee",
  // Soft sage trim reads ceremonial without competing with white florals.
  accentHex: "#b7c3ad",
  woodFarmTables: false,
  woodHex: "#7a5c3c",
};

const GARDEN_THEME: VenueTheme = {
  chairStyle: "crossback",
  chairUpholsteryHex: "#f1efe9",
  chairWoodHex: "#b78a55",
  chairSeatHex: "#efe7d6",
  // Cooler, leafy linen for round cocktail tables under the open sky.
  linenHex: "#eef0e6",
  tabletopHex: "#f3ecdd",
  accentHex: "#7d9b6a",
  woodFarmTables: true,
  woodHex: "#b0824f",
};

export function getVenueTheme(venue: VenueSetting): VenueTheme {
  if (venue === "church") return CHURCH_THEME;
  if (venue === "outdoor_garden") return GARDEN_THEME;
  return BALLROOM_THEME;
}
