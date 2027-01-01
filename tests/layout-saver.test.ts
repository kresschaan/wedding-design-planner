import { beforeEach, describe, expect, it, vi } from "vitest";
import { readDraft, writeDraft } from "@/lib/layout-draft";
import { createLayoutSaver } from "@/lib/layout-saver";
import type { LayoutPersistence, SaveRequest, SaveResult } from "@/lib/persistence/types";
import { snapshotOf } from "@/stores/layout-editor-store";
import { makeObject, makeRow, store, stubLocalStorage } from "./helpers";

/** Persistence whose requests the test finishes by hand. */
function controlledPersistence() {
  const requests: { request: SaveRequest; finish: (result: SaveResult) => void }[] = [];
  const persistence: LayoutPersistence = {
    savesVenueSetting: true,
    save: (request) => new Promise((finish) => requests.push({ request, finish })),
  };
  return { persistence, requests };
}

const saved = (updatedAt: string): SaveResult => ({ status: "saved", updatedAt });

beforeEach(() => {
  stubLocalStorage();
  store().hydrateFromRow(makeRow([makeObject("a")]));
});

describe("createLayoutSaver", () => {
  it("does nothing without unsaved edits", async () => {
    const { persistence, requests } = controlledPersistence();
    expect(await createLayoutSaver("layout-1", persistence).save("manual")).toBe(false);
    expect(requests).toHaveLength(0);
  });

  it("never runs two requests at once", async () => {
    const { persistence, requests } = controlledPersistence();
    const saver = createLayoutSaver("layout-1", persistence);
    store().setMeta({ name: "One" });
    const first = saver.save("auto");
    const second = saver.save("manual");
    expect(requests).toHaveLength(1);
    requests[0].finish(saved("t1"));
    await Promise.all([first, second]);
    expect(store().dirty).toBe(false);
  });

  it("keeps edits made during a save marked as unsaved, and flush stores them", async () => {
    const { persistence, requests } = controlledPersistence();
    const saver = createLayoutSaver("layout-1", persistence);
    store().setMeta({ name: "One" });
    void saver.save("auto");
    store().setMeta({ name: "Two" });
    writeDraft("layout-1", snapshotOf(store()), null);

    const flushed = saver.flush();
    requests[0].finish(saved("t1"));
    await vi.waitFor(() => expect(requests).toHaveLength(2));
    expect(readDraft("layout-1")).not.toBeNull();
    expect(requests[1].request).toMatchObject({ baseUpdatedAt: "t1", snapshot: { name: "Two" } });

    requests[1].finish(saved("t2"));
    expect(await flushed).toBe(true);
    expect(store().dirty).toBe(false);
    expect(readDraft("layout-1")).toBeNull();
  });

  it("keeps edits after a failed save and can try again", async () => {
    const save = vi
      .fn<LayoutPersistence["save"]>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(saved("t1"));
    const onFailed = vi.fn();
    const saver = createLayoutSaver("layout-1", { savesVenueSetting: true, save }, { onFailed });
    store().setMeta({ name: "One" });

    expect(await saver.save("manual")).toBe(false);
    expect(onFailed).toHaveBeenCalledWith("offline");
    expect(store()).toMatchObject({ dirty: true, isSaving: false, lastError: "offline" });
    expect(await saver.save("manual")).toBe(true);
  });

  it("only overwrites a newer version when the user saves by hand", async () => {
    const save = vi
      .fn<LayoutPersistence["save"]>()
      .mockResolvedValueOnce({ status: "conflict" })
      .mockResolvedValueOnce(saved("t2"));
    const saver = createLayoutSaver("layout-1", { savesVenueSetting: true, save });
    store().setMeta({ name: "One" });

    await saver.save("auto");
    await saver.save("auto");
    expect(save).toHaveBeenCalledTimes(1);

    expect(await saver.save("manual")).toBe(true);
    expect(save.mock.lastCall?.[0].baseUpdatedAt).toBeNull();
  });

  it("does not autosave a layout with unreadable items", async () => {
    const { persistence, requests } = controlledPersistence();
    store().hydrateFromRow(makeRow([makeObject("a")]), 2);
    store().setMeta({ name: "One" });
    await createLayoutSaver("layout-1", persistence).save("auto");
    expect(requests).toHaveLength(0);
  });

  it("leaves the store alone when another layout was opened meanwhile", async () => {
    const { persistence, requests } = controlledPersistence();
    store().setMeta({ name: "One" });
    const pending = createLayoutSaver("layout-1", persistence).save("auto");
    store().hydrateFromRow(makeRow([], { id: "layout-2", updated_at: "other" }));
    requests[0].finish(saved("t1"));
    await pending;
    expect(store()).toMatchObject({ layoutId: "layout-2", lastSavedAt: "other" });
  });
});
