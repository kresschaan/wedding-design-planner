import { vi } from "vitest";
import { defaultObjectForType } from "@/lib/sample-layout";
import { useLayoutEditorStore } from "@/stores/layout-editor-store";
import type { CanvasObject, LayoutRow } from "@/types/layout";

export function makeObject(id: string, overrides: Partial<CanvasObject> = {}): CanvasObject {
  return { ...defaultObjectForType("gift_table"), id, x: 200, y: 200, ...overrides };
}

export function makeRow(objects: CanvasObject[], overrides: Partial<LayoutRow> = {}): LayoutRow {
  return {
    id: "layout-1",
    user_id: "user-1",
    name: "Reception",
    venue_name: "Hall",
    location: "City",
    venue_setting: "ballroom",
    canvas_width: 1200,
    canvas_height: 800,
    layout_json: { version: 1, objects },
    created_at: "2026-01-01T00:00:00+00:00",
    updated_at: "2026-01-01T00:00:00+00:00",
    ...overrides,
  };
}

export const store = () => useLayoutEditorStore.getState();

/** Minimal localStorage. Like the real one, `Object.keys` lists the stored keys only. */
export function stubLocalStorage(): void {
  const entries: Record<string, string> = {};
  const define = (name: string, value: unknown) =>
    Object.defineProperty(entries, name, { value, enumerable: false });
  define("getItem", (key: string) => (Object.hasOwn(entries, key) ? entries[key] : null));
  define("setItem", (key: string, value: string) => void (entries[key] = value));
  define("removeItem", (key: string) => void delete entries[key]);
  vi.stubGlobal("window", { localStorage: entries });
}
