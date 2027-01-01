import { createClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";
import { createSupabasePersistence } from "@/lib/persistence/supabase-persistence";
import { snapshotOf } from "@/stores/layout-editor-store";
import { store } from "./helpers";

const BASE = "2026-01-01T00:00:00.123456+00:00";

/** The real client with a fake network, so the generated request is what gets checked. */
function setup(rows: object[], savesVenueSetting = true) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json(rows));
  const client = createClient("http://supabase.test", "test-key", { global: { fetch } });
  return { fetch, persistence: createSupabasePersistence({ savesVenueSetting }, () => client) };
}

const request = (baseUpdatedAt: string | null) => ({
  layoutId: "layout-1",
  snapshot: snapshotOf(store()),
  baseUpdatedAt,
});

it("updates only the version the edits started from", async () => {
  const { fetch, persistence } = setup([{ updated_at: "next" }]);
  expect(await persistence.save(request(BASE))).toEqual({ status: "saved", updatedAt: "next" });

  const [url, init] = fetch.mock.calls[0];
  const query = new URL(String(url)).searchParams;
  expect(init?.method).toBe("PATCH");
  expect(query.get("id")).toBe("eq.layout-1");
  expect(query.get("updated_at")).toBe(`eq.${BASE}`);
});

it("reports a conflict when that version is gone", async () => {
  const { persistence } = setup([]);
  expect(await persistence.save(request(BASE))).toEqual({ status: "conflict" });
});

it("reports a missing layout when overwriting matches nothing", async () => {
  const { fetch, persistence } = setup([]);
  expect(await persistence.save(request(null))).toMatchObject({ status: "error" });
  expect(new URL(String(fetch.mock.calls[0][0])).searchParams.has("updated_at")).toBe(false);
});

it("leaves the venue out when the column does not exist yet", async () => {
  const { fetch, persistence } = setup([{ updated_at: "next" }], false);
  await persistence.save(request(BASE));
  expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).not.toHaveProperty("venue_setting");
});
