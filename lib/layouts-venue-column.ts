import type { SupabaseClient } from "@supabase/supabase-js";

let knownToExist = false;

/**
 * Whether `public.layouts.venue_setting` exists (migration applied). Only a positive answer is
 * cached, so applying the migration takes effect without restarting the server.
 */
export async function layoutsTableHasVenueSettingColumn(
  supabase: SupabaseClient,
): Promise<boolean> {
  if (knownToExist) return true;
  const { error } = await supabase.from("layouts").select("venue_setting").limit(1);
  // Any other failure says nothing about the column. Assume it exists so that the real query
  // reports the problem.
  if (error) return !error.message.includes("venue_setting");
  knownToExist = true;
  return true;
}
