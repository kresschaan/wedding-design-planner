import { z } from "zod";
import { layoutSnapshotSchema, type LayoutSnapshot } from "@/lib/layout-json";
import { readJson, removeKey, removeKeysWithPrefix, writeJson } from "@/lib/browser-storage";

/**
 * Unsaved edits are mirrored to localStorage so a crash, a closed tab or a failed save does not
 * lose them. A draft is deleted as soon as the same edits are saved, and on sign-out.
 */
const DRAFT_PREFIX = "wdp.draft.v1.";

const draftSchema = z.object({
  savedAt: z.string(),
  baseUpdatedAt: z.string().nullable(),
  snapshot: layoutSnapshotSchema,
});

export type LayoutDraft = z.infer<typeof draftSchema>;

export function writeDraft(
  layoutId: string,
  snapshot: LayoutSnapshot,
  baseUpdatedAt: string | null,
): void {
  writeJson(DRAFT_PREFIX + layoutId, {
    savedAt: new Date().toISOString(),
    baseUpdatedAt,
    snapshot,
  } satisfies LayoutDraft);
}

export function readDraft(layoutId: string): LayoutDraft | null {
  const parsed = draftSchema.safeParse(readJson(DRAFT_PREFIX + layoutId));
  return parsed.success ? parsed.data : null;
}

export function clearDraft(layoutId: string): void {
  removeKey(DRAFT_PREFIX + layoutId);
}

export function clearAllDrafts(): void {
  removeKeysWithPrefix(DRAFT_PREFIX);
}
