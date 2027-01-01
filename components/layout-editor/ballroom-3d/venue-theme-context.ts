import { createContext, useContext } from "react";
import { getVenueTheme, type VenueTheme } from "@/lib/layout-3d/venue-theme";

/** Venue look & feel, provided once at the scene root and read by furniture. */
export const VenueThemeContext = createContext<VenueTheme>(getVenueTheme("ballroom"));
export const useVenueTheme = () => useContext(VenueThemeContext);

/** Shared dining proportions — round, banquet, and sweetheart tables + chair seats. */
export const DINING_TOP_Y = 0.74;
export const CHAIR_SEAT_Y = 0.46;
