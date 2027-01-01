"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { clampCanvasDimension } from "@/lib/canvas-size";
import { layoutsTableHasVenueSettingColumn } from "@/lib/layouts-venue-column";
import { createClient } from "@/lib/supabase/server";
import { newLayoutSchema } from "@/lib/validators/layout";
import {
  VENUE_DEFAULT_CANVAS,
  initialLayoutDocumentForVenue,
  parseVenueSetting,
} from "@/lib/venue-settings";

type ActionFailure = { error: string };

const NOT_AUTHENTICATED: ActionFailure = { error: "Not authenticated" };

/** Server actions are public endpoints, so each one checks the session itself. */
async function getAuthenticatedClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? { supabase, user } : null;
}

/** Database messages can reveal schema details: log them and show something neutral. */
function failure(publicMessage: string, cause?: { message: string } | null): ActionFailure {
  if (cause) console.error(`[layouts] ${publicMessage}: ${cause.message}`);
  return { error: publicMessage };
}

export async function createLayoutAction(
  formData: FormData,
): Promise<ActionFailure | { ok: true; id: string }> {
  const session = await getAuthenticatedClient();
  if (!session) return NOT_AUTHENTICATED;
  const { supabase, user } = session;

  const parsed = newLayoutSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return failure(parsed.error.issues[0].message);
  const { name, venueName, location, useTemplate, venueSetting } = parsed.data;
  const defaults = VENUE_DEFAULT_CANVAS[venueSetting];

  const hasVenueColumn = await layoutsTableHasVenueSettingColumn(supabase);
  const { data, error } = await supabase
    .from("layouts")
    .insert({
      user_id: user.id,
      name,
      venue_name: venueName || "Garden estate venue",
      location: location || "Philippines",
      ...(hasVenueColumn ? { venue_setting: venueSetting } : {}),
      canvas_width: clampCanvasDimension(parsed.data.canvasWidth, defaults.width),
      canvas_height: clampCanvasDimension(parsed.data.canvasHeight, defaults.height),
      layout_json: initialLayoutDocumentForVenue(venueSetting, useTemplate),
    })
    .select("id")
    .single();
  if (error) return failure("Could not create layout", error);

  revalidatePath("/dashboard");
  return { ok: true, id: data.id };
}

export async function duplicateLayoutAction(
  layoutId: string,
): Promise<ActionFailure | { ok: true; id: string }> {
  const session = await getAuthenticatedClient();
  if (!session) return NOT_AUTHENTICATED;
  if (!z.uuid().safeParse(layoutId).success) return failure("Layout not found");
  const { supabase, user } = session;

  const { data: row, error: fetchError } = await supabase
    .from("layouts")
    .select("*")
    .eq("id", layoutId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (fetchError) return failure("Could not duplicate layout", fetchError);
  if (!row) return failure("Layout not found");

  const hasVenueColumn = await layoutsTableHasVenueSettingColumn(supabase);
  const { data, error } = await supabase
    .from("layouts")
    .insert({
      user_id: user.id,
      name: `Copy of ${row.name}`.slice(0, 200),
      venue_name: row.venue_name,
      location: row.location,
      ...(hasVenueColumn ? { venue_setting: parseVenueSetting(row.venue_setting) } : {}),
      canvas_width: row.canvas_width,
      canvas_height: row.canvas_height,
      // Copied as stored. The editor validates it when the copy is opened.
      layout_json: row.layout_json,
    })
    .select("id")
    .single();
  if (error) return failure("Could not duplicate layout", error);

  revalidatePath("/dashboard");
  return { ok: true, id: data.id };
}

export async function deleteLayoutAction(layoutId: string): Promise<ActionFailure | { ok: true }> {
  const session = await getAuthenticatedClient();
  if (!session) return NOT_AUTHENTICATED;
  if (!z.uuid().safeParse(layoutId).success) return failure("Layout not found");
  const { supabase, user } = session;

  // RLS already limits this to the owner's rows. Selecting the result tells "deleted" apart
  // from "nothing matched", which PostgREST does not treat as an error.
  const { data, error } = await supabase
    .from("layouts")
    .delete()
    .eq("id", layoutId)
    .eq("user_id", user.id)
    .select("id");
  if (error) return failure("Could not delete layout", error);
  if (data.length === 0) return failure("Layout not found");

  revalidatePath("/dashboard");
  return { ok: true };
}
