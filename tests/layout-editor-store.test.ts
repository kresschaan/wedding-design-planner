import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_UNDO } from "@/stores/layout-editor-store";
import { makeObject, makeRow, store } from "./helpers";

const position = (id: string) => {
  const object = store().document.objects.find((o) => o.id === id);
  return object && [object.x, object.y];
};

beforeEach(() => {
  vi.useRealTimers();
  store().endPointerGesture();
  store().hydrateFromRow(makeRow([makeObject("a"), makeObject("b", { x: 400 })]));
});

describe("undo and redo", () => {
  it("restores the document and the selection that still exists", () => {
    store().setSelectedIds(["a"]);
    store().deleteSelection();
    expect(position("a")).toBeUndefined();

    store().undo();
    expect(position("a")).toEqual([200, 200]);
    expect(store().selectedIds).toEqual(["a"]);

    store().redo();
    expect(position("a")).toBeUndefined();
    expect(store().selectedIds).toEqual([]);
  });

  it("drops the redo history after a new edit", () => {
    store().deleteObjects(["a"]);
    store().undo();
    store().updateObject("b", { label: "New" });
    expect(store().redoStack).toHaveLength(0);
  });

  it("keeps at most MAX_UNDO steps", () => {
    for (let i = 0; i < MAX_UNDO + 10; i++) store().addObjectFromType("chair");
    expect(store().undoStack).toHaveLength(MAX_UNDO);
  });

  it("turns a whole drag into one step", () => {
    store().beginPointerGesture();
    for (let x = 220; x <= 300; x += 20) store().setManyObjectPositions([{ id: "a", x, y: 200 }]);
    store().endPointerGesture();
    expect(store().undoStack).toHaveLength(1);
    store().undo();
    expect(position("a")).toEqual([200, 200]);
  });

  it("does not record or clear anything for a click without movement", () => {
    store().deleteObjects(["b"]);
    store().undo();
    store().beginPointerGesture();
    store().setManyObjectPositions([{ id: "a", x: 200, y: 200 }]);
    store().endPointerGesture();
    expect(store().undoStack).toHaveLength(0);
    expect(store().redoStack).toHaveLength(1);
  });

  it("merges quick typing in one field but not edits to different fields", () => {
    vi.useFakeTimers();
    store().updateObject("a", { label: "G" });
    store().updateObject("a", { label: "Gi" });
    store().updateObject("a", { color: "#000000" });
    vi.advanceTimersByTime(5000);
    store().updateObject("a", { color: "#ffffff" });
    expect(store().undoStack).toHaveLength(3);
  });
});

describe("editing", () => {
  it("is not dirty after opening a layout, even if the page has to grow", () => {
    store().hydrateFromRow(makeRow([makeObject("far", { x: 2000 })]));
    expect(store().canvasWidth).toBeGreaterThan(2000);
    expect(store().dirty).toBe(false);
  });

  it("stops a nudge at the page edge without deforming the selection", () => {
    store().hydrateFromRow(makeRow([makeObject("a", { x: 10 }), makeObject("b", { x: 400 })]));
    store().setSelectedIds(["a", "b"]);
    store().nudgeSelection(-20, 0);
    expect([position("a"), position("b")]).toEqual([
      [0, 200],
      [390, 200],
    ]);
  });

  it("does not move locked items", () => {
    store().setSelectedIds(["a"]);
    store().setSelectionLocked(true);
    store().nudgeSelection(20, 0);
    expect(position("a")).toEqual([200, 200]);
  });

  it("replaces the previous chair ring instead of adding a second one", () => {
    store().hydrateFromRow(makeRow([makeObject("t", { type: "round_table", x: 400, y: 300 })]));
    store().placeChairRingAroundTable("t", 8);
    store().placeChairRingAroundTable("t", 6);
    const chairs = store().document.objects.filter((o) => o.type === "chair");
    expect(chairs).toHaveLength(6);
    expect(chairs.every((c) => c.meta.chairRingForTableId === "t")).toBe(true);
  });

  it("links a duplicated ring to the duplicated table", () => {
    store().hydrateFromRow(makeRow([makeObject("t", { type: "round_table", x: 400, y: 300 })]));
    store().placeChairRingAroundTable("t", 4, { includeTableInGroup: true });
    store().duplicateSelection();
    const copies = store().document.objects.filter((o) => store().selectedIds.includes(o.id));
    const table = copies.find((o) => o.type === "round_table");
    const chairs = copies.filter((o) => o.type === "chair");
    expect(chairs).toHaveLength(4);
    expect(chairs.every((c) => c.meta.chairRingForTableId === table?.id)).toBe(true);
    expect(table?.meta.groupId).not.toBe(
      store().document.objects.find((o) => o.id === "t")?.meta.groupId,
    );
  });
});
