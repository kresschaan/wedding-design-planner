import { z } from "zod";
import { parseVenueSetting } from "@/lib/venue-settings";

/** Fields of the "New layout" form as they arrive in FormData. */
export const newLayoutSchema = z.object({
  name: z
    .string("Name is required")
    .trim()
    .min(1, "Name is required")
    .max(200, "Use at most 200 characters for the name"),
  venueName: z.string().trim().max(200, "Use at most 200 characters for the venue").default(""),
  location: z.string().trim().max(200, "Use at most 200 characters for the location").default(""),
  /** A checkbox is only present when ticked. */
  useTemplate: z
    .string()
    .optional()
    .transform((value) => value !== undefined),
  venueSetting: z.unknown().optional().transform(parseVenueSetting),
  /** NaN falls back to the venue's default size when clamped. */
  canvasWidth: z
    .unknown()
    .optional()
    .transform((value) => (value ? Number(value) : Number.NaN)),
  canvasHeight: z
    .unknown()
    .optional()
    .transform((value) => (value ? Number(value) : Number.NaN)),
});
