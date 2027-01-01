import type { LayoutSnapshot } from "@/lib/layout-json";

export type SaveRequest = {
  layoutId: string;
  snapshot: LayoutSnapshot;
  /** `updated_at` the edits started from. `null` overwrites whatever is stored. */
  baseUpdatedAt: string | null;
};

export type SaveResult =
  | { status: "saved"; updatedAt: string }
  | { status: "conflict" }
  | { status: "error"; message: string };

/** Where the editor saves to: Supabase for accounts, localStorage for the public demo. */
export interface LayoutPersistence {
  readonly savesVenueSetting: boolean;
  save(request: SaveRequest): Promise<SaveResult>;
}
