import { z } from "zod";
import { layoutSnapshotSchema } from "@/lib/layout-json";
import { readJson, removeKey, writeJson } from "@/lib/browser-storage";
import { createDemoSnapshot } from "@/lib/demo-layout";
import type { LayoutRow } from "@/types/layout";
import type { LayoutPersistence } from "./types";

export const DEMO_LAYOUT_ID = "demo";
const DEMO_STORAGE_KEY = "wdp.demo.layout.v1";

const savedDemoSchema = z.object({ updatedAt: z.string(), snapshot: layoutSnapshotSchema });

/** Demo saves stay in this browser. Nothing here imports the Supabase client. */
export const demoPersistence: LayoutPersistence = {
  savesVenueSetting: true,
  async save({ snapshot }) {
    const updatedAt = new Date().toISOString();
    return writeJson(DEMO_STORAGE_KEY, { updatedAt, snapshot })
      ? { status: "saved", updatedAt }
      : { status: "error", message: "This browser did not allow the demo to store data." };
  },
};

export function loadDemoLayout(): LayoutRow {
  const saved = savedDemoSchema.safeParse(readJson(DEMO_STORAGE_KEY));
  const { snapshot, updatedAt } = saved.success
    ? saved.data
    : { snapshot: createDemoSnapshot(), updatedAt: new Date().toISOString() };
  return {
    id: DEMO_LAYOUT_ID,
    user_id: DEMO_LAYOUT_ID,
    name: snapshot.name,
    venue_name: snapshot.venueName,
    location: snapshot.location,
    venue_setting: snapshot.venueSetting,
    canvas_width: snapshot.canvasWidth,
    canvas_height: snapshot.canvasHeight,
    layout_json: snapshot.document,
    created_at: updatedAt,
    updated_at: updatedAt,
  };
}

export function clearDemoLayout(): void {
  removeKey(DEMO_STORAGE_KEY);
}
