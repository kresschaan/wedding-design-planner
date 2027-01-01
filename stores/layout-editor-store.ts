"use client";

import { create } from "zustand";
import {
  type CanvasObject,
  type CanvasObjectType,
  type LayoutJsonDocument,
  type LayoutRow,
  type VenueSetting,
  isTableLikeType,
} from "@/types/layout";
import {
  DEFAULT_CANVAS_HEIGHT,
  DEFAULT_CANVAS_WIDTH,
  defaultObjectForType,
  emptyLayoutDocument,
} from "@/lib/sample-layout";
import { MAX_LAYOUT_OBJECTS, type LayoutSnapshot } from "@/lib/layout-json";
import { clampCanvasDimension } from "@/lib/canvas-size";
import { reconcileCanvasWithObjects } from "@/lib/canvas-auto-expand";
import { parseLayoutClipboard, serializeLayoutClipboard } from "@/lib/layout-clipboard";
import { copyObjects } from "@/lib/layout-object-copy";
import { buildChairRing } from "@/lib/chair-ring-objects";
import { expandDragIdsForGroups } from "@/lib/layout-groups";
import type { LayoutDraft } from "@/lib/layout-draft";

export const LAYOUT_GRID = 20;
export const MAX_UNDO = 50;
/** Edits to the same field closer together than this become one undo step. */
const UNDO_COALESCE_MS = 1000;

export function snapToLayoutGrid(value: number, enabled: boolean): number {
  if (!enabled) return Math.round(value);
  return Math.round(value / LAYOUT_GRID) * LAYOUT_GRID;
}

/** Documents are never mutated in place, so a frame can hold a reference instead of a copy. */
export type UndoFrame = {
  document: LayoutJsonDocument;
  canvasWidth: number;
  canvasHeight: number;
  selectedIds: string[];
};

/**
 * State before the current drag or resize. It reaches the undo stack on the first real change,
 * so a plain click never creates an undo step or clears redo.
 */
let gesture: { start: UndoFrame | null } | null = null;
let lastUndoEdit: { key: string; at: number } | null = null;

function frameOf(s: LayoutEditorState): UndoFrame {
  return {
    document: s.document,
    canvasWidth: s.canvasWidth,
    canvasHeight: s.canvasHeight,
    selectedIds: s.selectedIds,
  };
}

function filterSelectionToExisting(selectedIds: string[], objects: CanvasObject[]): string[] {
  const ids = new Set(objects.map((o) => o.id));
  return selectedIds.filter((id) => ids.has(id));
}

export function snapshotOf(s: LayoutEditorState): LayoutSnapshot {
  return {
    name: s.name,
    venueName: s.venueName,
    location: s.location,
    venueSetting: s.venueSetting,
    canvasWidth: s.canvasWidth,
    canvasHeight: s.canvasHeight,
    document: s.document,
  };
}

/** Reference equality on the document is enough because every edit creates a new one. */
export function isSameSnapshot(a: LayoutSnapshot, b: LayoutSnapshot): boolean {
  return (Object.keys(a) as (keyof LayoutSnapshot)[]).every((key) => a[key] === b[key]);
}

/** 2D editor vs. Three.js ballroom walk-through preview. */
export type EditorDisplayMode = "floor_plan" | "ballroom_3d";
export type BallroomCameraPreset = "overview" | "entrance" | "top";
/** Orbit = drag-to-rotate; walk = first-person pointer-lock walkthrough. */
export type BallroomNavMode = "orbit" | "walk";

export interface LayoutEditorState {
  layoutId: string;
  name: string;
  venueName: string;
  location: string;
  venueSetting: VenueSetting;
  canvasWidth: number;
  canvasHeight: number;
  document: LayoutJsonDocument;
  selectedIds: string[];
  undoStack: UndoFrame[];
  redoStack: UndoFrame[];
  zoom: number;
  showGrid: boolean;
  snapToGrid: boolean;
  editorDisplayMode: EditorDisplayMode;
  ballroomCameraPreset: BallroomCameraPreset;
  ballroomShowWalls: boolean;
  ballroomShowChandeliers: boolean;
  ballroomShowFloorZones: boolean;
  ballroomNavMode: BallroomNavMode;
  ballroomShowPerson: boolean;
  ballroomAutoChairs: boolean;
  dirty: boolean;
  isSaving: boolean;
  lastError: string | null;
  /** `updated_at` of the version this session is based on. */
  lastSavedAt: string | null;
  /** Stored items that failed validation. Autosave waits for a manual save while this is > 0. */
  droppedCount: number;
  /** The stored version changed elsewhere. The next manual save overwrites it. */
  saveConflict: boolean;
  /** Unsaved work from an earlier session, waiting for the user to restore or discard it. */
  recoverableDraft: LayoutDraft | null;

  hydrateFromRow: (row: LayoutRow, droppedCount?: number) => void;
  /** Bring back unsaved work, for example a local draft. Undoable. */
  restoreSnapshot: (snapshot: LayoutSnapshot) => void;
  setMeta: (
    patch: Partial<{
      name: string;
      venueName: string;
      location: string;
      venueSetting: VenueSetting;
    }>,
  ) => void;
  setCanvasSize: (w: number, h: number) => void;
  /** Replace selection with these ids (dedupe, preserve order). */
  setSelectedIds: (ids: string[]) => void;
  /** Toggle id in selection (meta/ctrl-click). */
  toggleSelect: (id: string) => void;
  /**
   * Normal click: select only this object, unless it is already in the current
   * selection — then keep the multi-selection (for dragging the group).
   */
  pickObject: (id: string, additive: boolean) => void;
  clearSelection: () => void;
  beginPointerGesture: () => void;
  endPointerGesture: () => void;
  /** Record the current state for undo. Calls sharing a key in quick succession collapse. */
  pushUndoSnapshot: (coalesceKey?: string) => void;
  undo: () => void;
  redo: () => void;
  copySelection: () => void;
  pasteClipboard: () => Promise<void>;
  /** Append objects as one undo step and select them. */
  addObjects: (additions: CanvasObject[]) => void;
  addObjectFromType: (type: CanvasObjectType, at?: { x: number; y: number }) => void;
  updateObject: (id: string, patch: Partial<CanvasObject>) => void;
  deleteObjects: (ids: string[]) => void;
  deleteSelection: () => void;
  duplicateSelection: () => void;
  /** Assign one shared group id to the current selection (needs ≥2 objects). */
  groupSelection: () => void;
  /** Clear group id on selected objects (does not delete chairs from a ring). */
  ungroupSelection: () => void;
  /** Replace auto-placed chairs for this table and arrange them in a ring. */
  placeChairRingAroundTable: (
    tableId: string,
    count: number,
    options?: { includeTableInGroup?: boolean },
  ) => void;
  setSelectionLocked: (locked: boolean) => void;
  /** Move objects to exact positions. Callers decide on snapping so groups keep their shape. */
  setManyObjectPositions: (updates: { id: string; x: number; y: number }[]) => void;
  /** Move the selection and its groups, skipping locked items. Used by the arrow keys. */
  nudgeSelection: (dx: number, dy: number) => void;
  reconcileCanvas: () => void;
  setZoom: (z: number) => void;
  setEditorDisplayMode: (mode: EditorDisplayMode) => void;
  setBallroomCameraPreset: (preset: BallroomCameraPreset) => void;
  setBallroomShowWalls: (show: boolean) => void;
  setBallroomShowChandeliers: (show: boolean) => void;
  setBallroomShowFloorZones: (show: boolean) => void;
  setBallroomNavMode: (mode: BallroomNavMode) => void;
  setBallroomShowPerson: (show: boolean) => void;
  setBallroomAutoChairs: (show: boolean) => void;
  /** Clears `dirty` only if nothing changed since `saved` was captured. */
  markSaved: (updatedAt: string, saved: LayoutSnapshot) => void;
  setSaving: (v: boolean) => void;
  setError: (msg: string | null) => void;
  /** Replace the whole canvas (and optionally its size) as one undo step. */
  loadDocument: (doc: LayoutJsonDocument, canvas?: { width: number; height: number }) => void;
}

export const useLayoutEditorStore = create<LayoutEditorState>((set, get) => ({
  layoutId: "",
  name: "Untitled layout",
  venueName: "Garden estate venue",
  location: "Philippines",
  venueSetting: "ballroom",
  canvasWidth: DEFAULT_CANVAS_WIDTH,
  canvasHeight: DEFAULT_CANVAS_HEIGHT,
  document: emptyLayoutDocument(),
  selectedIds: [],
  undoStack: [],
  redoStack: [],
  zoom: 1,
  showGrid: true,
  snapToGrid: true,
  editorDisplayMode: "floor_plan",
  ballroomCameraPreset: "overview",
  ballroomShowWalls: true,
  ballroomShowChandeliers: true,
  ballroomShowFloorZones: true,
  ballroomNavMode: "orbit",
  ballroomShowPerson: true,
  ballroomAutoChairs: true,
  dirty: false,
  isSaving: false,
  lastError: null,
  lastSavedAt: null,
  droppedCount: 0,
  saveConflict: false,
  recoverableDraft: null,

  hydrateFromRow: (row, droppedCount = 0) => {
    gesture = null;
    lastUndoEdit = null;
    // Growing the page to fit its content is derived state, so opening a layout is not an edit.
    const fitted = reconcileCanvasWithObjects(
      row.canvas_width,
      row.canvas_height,
      row.layout_json.objects,
      get().snapToGrid,
    );
    set({
      layoutId: row.id,
      name: row.name,
      venueName: row.venue_name,
      location: row.location,
      venueSetting: row.venue_setting,
      canvasWidth: fitted?.canvasWidth ?? row.canvas_width,
      canvasHeight: fitted?.canvasHeight ?? row.canvas_height,
      document: fitted ? { version: 1, objects: fitted.objects } : row.layout_json,
      selectedIds: [],
      undoStack: [],
      redoStack: [],
      dirty: false,
      isSaving: false,
      lastSavedAt: row.updated_at,
      lastError: null,
      droppedCount,
      saveConflict: false,
      recoverableDraft: null,
      editorDisplayMode: "floor_plan",
    });
  },

  restoreSnapshot: (snapshot) => {
    get().pushUndoSnapshot();
    set({ ...snapshot, selectedIds: [], dirty: true });
    get().reconcileCanvas();
  },

  setMeta: (patch) => {
    set({ ...patch, dirty: true });
  },

  setCanvasSize: (w, h) => {
    const s = get();
    const canvasWidth = clampCanvasDimension(w, s.canvasWidth);
    const canvasHeight = clampCanvasDimension(h, s.canvasHeight);
    if (canvasWidth === s.canvasWidth && canvasHeight === s.canvasHeight) return;
    s.pushUndoSnapshot("canvas-size");
    set({ canvasWidth, canvasHeight, dirty: true });
  },

  setSelectedIds: (ids) => set({ selectedIds: [...new Set(ids)] }),

  toggleSelect: (id) => {
    set((s) => {
      const i = s.selectedIds.indexOf(id);
      if (i >= 0) {
        return { selectedIds: s.selectedIds.filter((x) => x !== id) };
      }
      return { selectedIds: [...s.selectedIds, id] };
    });
  },

  pickObject: (id, additive) => {
    if (additive) {
      get().toggleSelect(id);
      return;
    }
    set((s) => {
      if (s.selectedIds.includes(id)) {
        return {};
      }
      return { selectedIds: [id] };
    });
  },

  clearSelection: () => set({ selectedIds: [] }),

  beginPointerGesture: () => {
    gesture = { start: frameOf(get()) };
  },

  endPointerGesture: () => {
    gesture = null;
  },

  pushUndoSnapshot: (coalesceKey) => {
    const now = Date.now();
    if (gesture) {
      if (!gesture.start) return;
      const { start } = gesture;
      gesture.start = null;
      lastUndoEdit = null;
      set((s) => ({ undoStack: [...s.undoStack, start].slice(-MAX_UNDO), redoStack: [] }));
      return;
    }
    const continuesLastEdit =
      coalesceKey !== undefined &&
      lastUndoEdit?.key === coalesceKey &&
      now - lastUndoEdit.at < UNDO_COALESCE_MS;
    lastUndoEdit = coalesceKey === undefined ? null : { key: coalesceKey, at: now };
    if (continuesLastEdit) return;
    set((s) => ({ undoStack: [...s.undoStack, frameOf(s)].slice(-MAX_UNDO), redoStack: [] }));
  },

  undo: () => {
    const s = get();
    const prev = s.undoStack.at(-1);
    if (!prev || gesture) return;
    lastUndoEdit = null;
    set({
      ...prev,
      selectedIds: filterSelectionToExisting(prev.selectedIds, prev.document.objects),
      undoStack: s.undoStack.slice(0, -1),
      redoStack: [...s.redoStack, frameOf(s)],
      dirty: true,
    });
  },

  redo: () => {
    const s = get();
    const next = s.redoStack.at(-1);
    if (!next || gesture) return;
    lastUndoEdit = null;
    set({
      ...next,
      selectedIds: filterSelectionToExisting(next.selectedIds, next.document.objects),
      undoStack: [...s.undoStack, frameOf(s)].slice(-MAX_UNDO),
      redoStack: s.redoStack.slice(0, -1),
      dirty: true,
    });
  },

  copySelection: () => {
    const s = get();
    const idSet = new Set(s.selectedIds);
    const ordered = s.document.objects.filter((o) => idSet.has(o.id));
    if (ordered.length === 0) return;
    const text = serializeLayoutClipboard(ordered);
    void navigator.clipboard?.writeText(text).catch(() => {});
  },

  pasteClipboard: async () => {
    let text = "";
    try {
      text = await navigator.clipboard.readText();
    } catch {
      return;
    }
    const objects = parseLayoutClipboard(text);
    if (!objects) return;
    get().addObjects(copyObjects(objects, snapToLayoutGrid(32, get().snapToGrid)));
  },

  addObjects: (additions) => {
    const s = get();
    if (additions.length === 0) return;
    if (s.document.objects.length + additions.length > MAX_LAYOUT_OBJECTS) {
      set({ lastError: `A layout can hold up to ${MAX_LAYOUT_OBJECTS} items.` });
      return;
    }
    s.pushUndoSnapshot();
    set({
      document: { version: 1, objects: [...s.document.objects, ...additions] },
      selectedIds: additions.map((o) => o.id),
      dirty: true,
    });
    get().reconcileCanvas();
  },

  addObjectFromType: (type, at) => {
    const { snapToGrid, addObjects } = get();
    addObjects([
      {
        ...defaultObjectForType(type),
        id: crypto.randomUUID(),
        x: snapToLayoutGrid(Math.max(0, at?.x ?? 120), snapToGrid),
        y: snapToLayoutGrid(Math.max(0, at?.y ?? 120), snapToGrid),
      },
    ]);
  },

  updateObject: (id, patch) => {
    const field = Object.keys(patch.meta ?? patch).join();
    get().pushUndoSnapshot(`${id}:${field}`);
    set((s) => ({
      document: {
        version: 1,
        objects: s.document.objects.map((o) =>
          o.id === id
            ? {
                ...o,
                ...patch,
                meta: { ...o.meta, ...(patch.meta ?? {}) },
              }
            : o,
        ),
      },
      dirty: true,
    }));
    const geom = (["x", "y", "width", "height", "rotation"] as const).some((k) => k in patch);
    if (geom) get().reconcileCanvas();
  },

  deleteObjects: (ids) => {
    if (ids.length === 0) return;
    get().pushUndoSnapshot();
    const idSet = new Set(ids);
    set((s) => ({
      document: {
        version: 1,
        objects: s.document.objects.filter((o) => !idSet.has(o.id)),
      },
      selectedIds: s.selectedIds.filter((id) => !idSet.has(id)),
      dirty: true,
    }));
  },

  deleteSelection: () => {
    const ids = get().selectedIds;
    if (ids.length === 0) return;
    get().deleteObjects(ids);
  },

  duplicateSelection: () => {
    const s = get();
    const selected = new Set(s.selectedIds);
    const source = s.document.objects.filter((o) => selected.has(o.id));
    s.addObjects(copyObjects(source, 24, (label) => (label ? `${label} (copy)` : label)));
  },

  groupSelection: () => {
    const s = get();
    if (s.selectedIds.length < 2) return;
    get().pushUndoSnapshot();
    const gid = crypto.randomUUID();
    const sel = new Set(s.selectedIds);
    set((st) => ({
      document: {
        version: 1,
        objects: st.document.objects.map((o) =>
          sel.has(o.id) ? { ...o, meta: { ...o.meta, groupId: gid } } : o,
        ),
      },
      dirty: true,
    }));
  },

  ungroupSelection: () => {
    const s = get();
    if (s.selectedIds.length === 0) return;
    get().pushUndoSnapshot();
    const sel = new Set(s.selectedIds);
    set((st) => ({
      document: {
        version: 1,
        objects: st.document.objects.map((o) =>
          sel.has(o.id) ? { ...o, meta: { ...o.meta, groupId: undefined } } : o,
        ),
      },
      dirty: true,
    }));
  },

  placeChairRingAroundTable: (tableId, count, options) => {
    const s = get();
    const table = s.document.objects.find((o) => o.id === tableId && isTableLikeType(o.type));
    if (!table) return;
    const n = Math.min(24, Math.max(1, Math.round(count)));
    const groupId = crypto.randomUUID();
    const chairs = buildChairRing(
      table,
      n,
      s.venueSetting,
      { width: s.canvasWidth, height: s.canvasHeight },
      groupId,
    );
    const kept = s.document.objects
      .filter((o) => !(o.type === "chair" && o.meta.chairRingForTableId === tableId))
      .map((o) => {
        if (o.id !== tableId) return o;
        const meta = { ...o.meta, seatCount: n };
        if (options?.includeTableInGroup) meta.groupId = groupId;
        return { ...o, meta };
      });
    if (kept.length + chairs.length > MAX_LAYOUT_OBJECTS) {
      set({ lastError: `A layout can hold up to ${MAX_LAYOUT_OBJECTS} items.` });
      return;
    }

    s.pushUndoSnapshot();
    const chairIds = chairs.map((c) => c.id);
    set({
      document: { version: 1, objects: [...kept, ...chairs] },
      selectedIds: options?.includeTableInGroup ? [tableId, ...chairIds] : chairIds,
      dirty: true,
    });
    get().reconcileCanvas();
  },

  setSelectionLocked: (locked) => {
    const ids = get().selectedIds;
    if (ids.length === 0) return;
    get().pushUndoSnapshot();
    const sel = new Set(ids);
    set((st) => ({
      document: {
        version: 1,
        objects: st.document.objects.map((o) =>
          sel.has(o.id) ? { ...o, meta: { ...o.meta, locked } } : o,
        ),
      },
      dirty: true,
    }));
  },

  setManyObjectPositions: (updates) => {
    const map = new Map(updates.map((u) => [u.id, u] as const));
    let moved = false;
    const objects = get().document.objects.map((o) => {
      const u = map.get(o.id);
      if (!u) return o;
      const x = Math.round(u.x);
      const y = Math.round(u.y);
      if (x === o.x && y === o.y) return o;
      moved = true;
      return { ...o, x, y };
    });
    if (!moved) return;
    get().pushUndoSnapshot();
    set({ document: { version: 1, objects }, dirty: true });
    get().reconcileCanvas();
  },

  nudgeSelection: (dx, dy) => {
    const s = get();
    const ids = new Set(expandDragIdsForGroups(s.selectedIds, s.document.objects));
    const moving = s.document.objects.filter((o) => ids.has(o.id));
    if (moving.length === 0) return;
    // Stop the whole selection at the page edge so its shape is kept.
    const stepX = Math.max(dx, -Math.min(...moving.map((o) => o.x)));
    const stepY = Math.max(dy, -Math.min(...moving.map((o) => o.y)));
    if (stepX === 0 && stepY === 0) return;
    s.pushUndoSnapshot("nudge");
    set({
      document: {
        version: 1,
        objects: s.document.objects.map((o) =>
          ids.has(o.id) ? { ...o, x: o.x + stepX, y: o.y + stepY } : o,
        ),
      },
      dirty: true,
    });
    get().reconcileCanvas();
  },

  reconcileCanvas: () => {
    const s = get();
    const out = reconcileCanvasWithObjects(
      s.canvasWidth,
      s.canvasHeight,
      s.document.objects,
      s.snapToGrid,
    );
    if (!out) return;
    set({
      canvasWidth: out.canvasWidth,
      canvasHeight: out.canvasHeight,
      document: { version: 1, objects: out.objects },
      dirty: true,
    });
  },

  setZoom: (z) => set({ zoom: Math.min(1.6, Math.max(0.45, Math.round(z * 10) / 10)) }),

  setEditorDisplayMode: (mode) => set({ editorDisplayMode: mode }),
  setBallroomCameraPreset: (preset) => set({ ballroomCameraPreset: preset }),
  setBallroomShowWalls: (show) => set({ ballroomShowWalls: show }),
  setBallroomShowChandeliers: (show) => set({ ballroomShowChandeliers: show }),
  setBallroomShowFloorZones: (show) => set({ ballroomShowFloorZones: show }),
  setBallroomNavMode: (mode) => set({ ballroomNavMode: mode }),
  setBallroomShowPerson: (show) => set({ ballroomShowPerson: show }),
  setBallroomAutoChairs: (show) => set({ ballroomAutoChairs: show }),

  markSaved: (updatedAt, saved) =>
    set((s) => ({
      dirty: !isSameSnapshot(snapshotOf(s), saved),
      lastSavedAt: updatedAt,
      lastError: null,
      droppedCount: 0,
      saveConflict: false,
    })),
  setSaving: (v) => set({ isSaving: v }),
  setError: (msg) => set({ lastError: msg }),

  loadDocument: (doc, canvas) => {
    get().pushUndoSnapshot();
    set({
      document: doc,
      ...(canvas ? { canvasWidth: canvas.width, canvasHeight: canvas.height } : {}),
      selectedIds: [],
      dirty: true,
    });
    get().reconcileCanvas();
  },
}));
