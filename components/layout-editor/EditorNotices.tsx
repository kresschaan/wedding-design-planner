"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { clearDraft } from "@/lib/layout-draft";
import { useLayoutEditorStore } from "@/stores/layout-editor-store";

function Notice({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 bg-amber-50/90 px-4 py-2 text-sm text-amber-950"
    >
      <p>{children}</p>
      {actions ? <div className="flex gap-2">{actions}</div> : null}
    </div>
  );
}

/** Situations where the user has to decide before their work is at risk. */
export function EditorNotices() {
  const layoutId = useLayoutEditorStore((s) => s.layoutId);
  const droppedCount = useLayoutEditorStore((s) => s.droppedCount);
  const draft = useLayoutEditorStore((s) => s.recoverableDraft);
  const savedElsewhere = useLayoutEditorStore(
    (s) => s.recoverableDraft !== null && s.recoverableDraft.baseUpdatedAt !== s.lastSavedAt,
  );

  const resolveDraft = (restore: boolean) => {
    if (draft && restore) useLayoutEditorStore.getState().restoreSnapshot(draft.snapshot);
    // Once new edits exist, the stored draft is theirs and not the one being discarded.
    else if (!useLayoutEditorStore.getState().dirty) clearDraft(layoutId);
    useLayoutEditorStore.setState({ recoverableDraft: null });
  };

  return (
    <>
      {droppedCount > 0 ? (
        <Notice>
          {droppedCount === 1 ? "1 stored item" : `${droppedCount} stored items`} could not be read
          and {droppedCount === 1 ? "is" : "are"} not shown. Autosave is paused. Saving now removes{" "}
          {droppedCount === 1 ? "it" : "them"} for good.
        </Notice>
      ) : null}
      {draft ? (
        <Notice
          actions={
            <>
              <Button type="button" size="sm" onClick={() => resolveDraft(true)}>
                Restore
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => resolveDraft(false)}>
                Discard
              </Button>
            </>
          }
        >
          Unsaved changes from{" "}
          {new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(
            new Date(draft.savedAt),
          )}{" "}
          were kept in this browser.
          {savedElsewhere
            ? " The layout has been saved since, so restoring replaces that work."
            : ""}
        </Notice>
      ) : null}
    </>
  );
}
