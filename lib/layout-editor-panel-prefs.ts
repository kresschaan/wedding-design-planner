import { z } from "zod";
import { readJson, writeJson } from "@/lib/browser-storage";

const STORAGE_KEY = "wdp.layoutEditor.panels.v1";
const CHANGE_EVENT = "wdp:layout-editor-panels";

const prefsSchema = z.object({ leftOpen: z.boolean(), rightOpen: z.boolean() });

export type LayoutEditorPanelPrefs = z.infer<typeof prefsSchema>;

export const DEFAULT_LAYOUT_EDITOR_PANEL_PREFS: LayoutEditorPanelPrefs = {
  leftOpen: false,
  rightOpen: false,
};

let snapshotCache: LayoutEditorPanelPrefs = DEFAULT_LAYOUT_EDITOR_PANEL_PREFS;
/** False until client mount so SSR + first paint match (avoid hydration mismatch). */
let clientPrefsHydrated = false;

export function markLayoutEditorPanelPrefsHydrated(): void {
  if (typeof window === "undefined" || clientPrefsHydrated) return;
  clientPrefsHydrated = true;
  snapshotCache = readFromStorage();
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

function parsePrefs(stored: unknown): LayoutEditorPanelPrefs {
  const parsed = prefsSchema.safeParse(stored);
  return parsed.success ? parsed.data : DEFAULT_LAYOUT_EDITOR_PANEL_PREFS;
}

function readFromStorage(): LayoutEditorPanelPrefs {
  if (typeof window === "undefined") return DEFAULT_LAYOUT_EDITOR_PANEL_PREFS;
  return parsePrefs(readJson(STORAGE_KEY));
}

/** Stable reference when values are unchanged (for useSyncExternalStore). */
export function getLayoutEditorPanelPrefsSnapshot(): LayoutEditorPanelPrefs {
  if (typeof window === "undefined" || !clientPrefsHydrated) {
    return DEFAULT_LAYOUT_EDITOR_PANEL_PREFS;
  }
  const next = readFromStorage();
  if (snapshotCache.leftOpen === next.leftOpen && snapshotCache.rightOpen === next.rightOpen) {
    return snapshotCache;
  }
  snapshotCache = next;
  return snapshotCache;
}

export function getLayoutEditorPanelPrefsServerSnapshot(): LayoutEditorPanelPrefs {
  return DEFAULT_LAYOUT_EDITOR_PANEL_PREFS;
}

export function subscribeLayoutEditorPanelPrefs(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const on = () => onStoreChange();
  window.addEventListener(CHANGE_EVENT, on);
  window.addEventListener("storage", on);
  return () => {
    window.removeEventListener(CHANGE_EVENT, on);
    window.removeEventListener("storage", on);
  };
}

export function patchLayoutEditorPanelPrefs(patch: Partial<LayoutEditorPanelPrefs>): void {
  if (typeof window === "undefined") return;
  if (!clientPrefsHydrated) {
    markLayoutEditorPanelPrefsHydrated();
  }
  const cur = readFromStorage();
  const next: LayoutEditorPanelPrefs = {
    leftOpen: patch.leftOpen ?? cur.leftOpen,
    rightOpen: patch.rightOpen ?? cur.rightOpen,
  };
  writeJson(STORAGE_KEY, next);
  snapshotCache = next;
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}
