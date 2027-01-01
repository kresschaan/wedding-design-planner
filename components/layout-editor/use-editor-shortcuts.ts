"use client";

import { useEffect } from "react";
import { isEditableTarget } from "@/lib/dom";
import { LAYOUT_GRID, useLayoutEditorStore } from "@/stores/layout-editor-store";

const ARROW_STEPS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Widgets that already give the arrow keys a meaning of their own. */
const ARROW_KEY_WIDGETS =
  '[role="tablist"], [role="menu"], [role="listbox"], [role="dialog"], [role="radiogroup"]';

function handleShortcut(e: KeyboardEvent): void {
  if (e.defaultPrevented || isEditableTarget(e.target)) return;
  const store = useLayoutEditorStore.getState();
  const mod = e.metaKey || e.ctrlKey;
  const key = e.key.toLowerCase();

  if (mod && key === "z") {
    e.preventDefault();
    if (e.shiftKey) store.redo();
    else store.undo();
    return;
  }
  if (mod && key === "y") {
    e.preventDefault();
    store.redo();
    return;
  }

  // The 3D view is a preview. Its arrow keys move the camera, and a stray Delete there would
  // remove objects the user cannot see being selected.
  if (store.editorDisplayMode !== "floor_plan") return;

  if (mod && key === "c") {
    // Leave normal text copying alone when nothing on the canvas is selected.
    if (store.selectedIds.length === 0) return;
    e.preventDefault();
    store.copySelection();
    return;
  }
  if (mod && key === "v") {
    e.preventDefault();
    void store.pasteClipboard();
    return;
  }
  if (mod || e.altKey) return;

  if (key === "escape") {
    store.clearSelection();
    return;
  }
  if (store.selectedIds.length === 0) return;
  if (key === "backspace" || key === "delete") {
    e.preventDefault();
    store.deleteSelection();
    return;
  }
  const step = ARROW_STEPS[e.key];
  if (step && !(e.target instanceof Element && e.target.closest(ARROW_KEY_WIDGETS))) {
    e.preventDefault();
    const distance = e.shiftKey ? 1 : LAYOUT_GRID;
    store.nudgeSelection(step[0] * distance, step[1] * distance);
  }
}

export function useEditorShortcuts(): void {
  useEffect(() => {
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);
}
