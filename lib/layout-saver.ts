import { clearDraft } from "@/lib/layout-draft";
import type { LayoutPersistence, SaveResult } from "@/lib/persistence/types";
import { snapshotOf, useLayoutEditorStore } from "@/stores/layout-editor-store";

export type SaveSource = "manual" | "auto";

export const SAVE_CONFLICT_MESSAGE =
  "This layout was changed in another tab or device. Reload to see that version, or use Save now to overwrite it.";

type SaverCallbacks = {
  onSaved?: (source: SaveSource) => void;
  onFailed?: (message: string) => void;
};

export interface LayoutSaver {
  /** Resolves true when the edits present at call time were stored. */
  save(source: SaveSource): Promise<boolean>;
  /** Saves until nothing is left unsaved. Used before leaving the editor. */
  flush(): Promise<boolean>;
}

/**
 * Runs saves for one layout, one at a time. Requests are never in flight together, so a slow
 * older save cannot land after a newer one.
 */
export function createLayoutSaver(
  layoutId: string,
  persistence: LayoutPersistence,
  callbacks: SaverCallbacks = {},
): LayoutSaver {
  let inFlight: Promise<boolean> | null = null;
  const store = useLayoutEditorStore;
  /** The store may already show another layout by the time a request finishes. */
  const isCurrent = () => store.getState().layoutId === layoutId;

  async function run(source: SaveSource): Promise<boolean> {
    const state = store.getState();
    const snapshot = snapshotOf(state);
    state.setSaving(true);
    state.setError(null);

    let result: SaveResult;
    try {
      result = await persistence.save({
        layoutId,
        snapshot,
        baseUpdatedAt: state.saveConflict ? null : state.lastSavedAt,
      });
    } catch (error) {
      result = {
        status: "error",
        message: error instanceof Error ? error.message : "The save request failed.",
      };
    }

    if (isCurrent()) store.getState().setSaving(false);

    if (result.status === "saved") {
      if (isCurrent()) store.getState().markSaved(result.updatedAt, snapshot);
      // Edits made during the request are still unsaved, so their draft has to stay.
      if (!isCurrent() || !store.getState().dirty) clearDraft(layoutId);
      callbacks.onSaved?.(source);
      return true;
    }

    const message = result.status === "conflict" ? SAVE_CONFLICT_MESSAGE : result.message;
    if (isCurrent()) {
      store.setState({ saveConflict: result.status === "conflict" || state.saveConflict });
      store.getState().setError(message);
    }
    callbacks.onFailed?.(message);
    return false;
  }

  function save(source: SaveSource): Promise<boolean> {
    if (inFlight) return inFlight;
    const state = store.getState();
    if (!isCurrent() || !state.dirty) return Promise.resolve(false);
    // Both states need a person to decide, otherwise autosave would make a loss permanent.
    if (source === "auto" && (state.saveConflict || state.droppedCount > 0)) {
      return Promise.resolve(false);
    }
    inFlight = run(source).finally(() => {
      inFlight = null;
    });
    return inFlight;
  }

  async function flush(): Promise<boolean> {
    if (inFlight) await inFlight;
    if (!isCurrent() || !store.getState().dirty) return true;
    await save("auto");
    return !store.getState().dirty;
  }

  return { save, flush };
}
