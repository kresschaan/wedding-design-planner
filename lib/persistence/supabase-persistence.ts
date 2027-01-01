import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import type { LayoutPersistence } from "./types";

/**
 * Saves through the signed-in user's session, so Row Level Security decides which rows match.
 * Filtering on `updated_at` makes the write conditional: if another tab saved first, no row
 * matches and the caller gets a conflict instead of silently overwriting that work.
 */
export function createSupabasePersistence(
  { savesVenueSetting }: { savesVenueSetting: boolean },
  getClient: () => SupabaseClient = createClient,
): LayoutPersistence {
  return {
    savesVenueSetting,
    async save({ layoutId, snapshot, baseUpdatedAt }) {
      let query = getClient()
        .from("layouts")
        .update({
          name: snapshot.name.trim() || "Untitled layout",
          venue_name: snapshot.venueName,
          location: snapshot.location,
          canvas_width: snapshot.canvasWidth,
          canvas_height: snapshot.canvasHeight,
          layout_json: snapshot.document,
          ...(savesVenueSetting ? { venue_setting: snapshot.venueSetting } : {}),
        })
        .eq("id", layoutId);
      if (baseUpdatedAt !== null) query = query.eq("updated_at", baseUpdatedAt);

      const { data, error } = await query.select("updated_at").maybeSingle();
      if (error) return { status: "error", message: error.message };
      if (data) return { status: "saved", updatedAt: String(data.updated_at) };
      if (baseUpdatedAt !== null) return { status: "conflict" };
      return {
        status: "error",
        message: "This layout no longer exists or you no longer have access to it.",
      };
    },
  };
}
