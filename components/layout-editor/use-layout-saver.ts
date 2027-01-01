"use client";

import { useLayoutEffect, useMemo, useState } from "react";
import { LAYOUT_AUTO_SAVE_INTERVAL_MS } from "@/lib/layout-auto-save";
import { readDraft, writeDraft } from "@/lib/layout-draft";
import { createLayoutSaver, type LayoutSaver } from "@/lib/layout-saver";
import { notify } from "@/lib/notify";
import type { LayoutPersistence } from "@/lib/persistence/types";
import type { LayoutRow } from "@/types/layout";
import { isSameSnapshot, snapshotOf, useLayoutEditorStore } from "@/stores/layout-editor-store";

const DRAFT_DEBOUNCE_MS = 800;

/** Loads the layout into the store and owns saving, autosave, drafts and leave protection. */
export function useLayoutSaver(
  initialRow: LayoutRow,
  droppedCount: number,
  persistence: LayoutPersistence,
  onSaved?: () => void,
): LayoutSaver {
  // Saving refreshes the route, which passes a new row for the same layout. Keep the first one:
  // loading the refreshed row would throw away edits made since. The editor is keyed by id.
  const [initial] = useState({ row: initialRow, droppedCount });
  const layoutId = initial.row.id;

  const saver = useMemo(
    () =>
      createLayoutSaver(layoutId, persistence, {
        onSaved: (source) => {
          if (source === "manual") notify.success("Layout saved");
          else notify.success("Layout auto-saved", { duration: 2500 });
          onSaved?.();
        },
        onFailed: (message) => notify.error("Could not save layout", { description: message }),
      }),
    [layoutId, persistence, onSaved],
  );

  // Layout effects run before paint, so the previous layout never flashes on screen.
  useLayoutEffect(() => {
    useLayoutEditorStore.getState().hydrateFromRow(initial.row, initial.droppedCount);
    useLayoutEditorStore.setState({ recoverableDraft: readDraft(initial.row.id) });
  }, [initial]);

  useLayoutEffect(() => {
    let timer: number | undefined;
    const storeDraft = () => {
      const state = useLayoutEditorStore.getState();
      if (state.layoutId === layoutId && state.dirty) {
        writeDraft(layoutId, snapshotOf(state), state.lastSavedAt);
      }
    };
    const unsubscribe = useLayoutEditorStore.subscribe((state, previous) => {
      if (!state.dirty) {
        window.clearTimeout(timer);
        return;
      }
      if (isSameSnapshot(snapshotOf(state), snapshotOf(previous))) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(storeDraft, DRAFT_DEBOUNCE_MS);
    });
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!useLayoutEditorStore.getState().dirty) return;
      storeDraft();
      event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pagehide", storeDraft);
    const interval = window.setInterval(
      () => void saver.save("auto"),
      LAYOUT_AUTO_SAVE_INTERVAL_MS,
    );

    return () => {
      unsubscribe();
      window.clearTimeout(timer);
      window.clearInterval(interval);
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pagehide", storeDraft);
      // Covers in-app navigation such as the browser Back button.
      storeDraft();
      void saver.save("auto");
    };
  }, [layoutId, saver]);

  return saver;
}
