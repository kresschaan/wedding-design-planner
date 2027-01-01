import { describe, expect, it } from "vitest";
import bccSample from "@/data/bcc-sample-layout.json";
import { createDemoSnapshot } from "@/lib/demo-layout";
import { parseLayoutClipboard, serializeLayoutClipboard } from "@/lib/layout-clipboard";
import { layoutSnapshotSchema, parseLayoutJson } from "@/lib/layout-json";
import { initialLayoutDocumentForVenue } from "@/lib/venue-settings";
import { VENUE_SETTINGS } from "@/types/layout";
import { makeObject } from "./helpers";

describe("parseLayoutJson", () => {
  it("round-trips every built-in template unchanged", () => {
    for (const venue of VENUE_SETTINGS) {
      const document = initialLayoutDocumentForVenue(venue, true);
      const parsed = parseLayoutJson(JSON.parse(JSON.stringify(document)));
      expect(parsed).toMatchObject({ ok: true, droppedCount: 0 });
      expect(parsed.ok && parsed.document.objects).toHaveLength(document.objects.length);
    }
    expect(parseLayoutJson(bccSample)).toMatchObject({ ok: true, droppedCount: 0 });
  });

  it("drops and counts objects with unusable geometry or an unknown type", () => {
    const parsed = parseLayoutJson({
      version: 1,
      objects: [
        makeObject("good"),
        { ...makeObject("nan"), x: null },
        { ...makeObject("flat"), width: 0 },
        { ...makeObject("alien"), type: "ufo" },
      ],
    });
    expect(parsed).toMatchObject({ ok: true, droppedCount: 3 });
  });

  it("repairs cosmetic fields instead of dropping the object", () => {
    const parsed = parseLayoutJson({
      version: 1,
      objects: [{ ...makeObject("a"), label: 7, meta: { guestNames: "x", locked: true } }],
    });
    expect(parsed).toMatchObject({
      droppedCount: 0,
      document: { objects: [{ label: "", meta: { locked: true, guestNames: undefined } }] },
    });
  });

  it("gives duplicate ids a new one", () => {
    const parsed = parseLayoutJson({ version: 1, objects: [makeObject("a"), makeObject("a")] });
    const ids = parsed.ok ? parsed.document.objects.map((o) => o.id) : [];
    expect(new Set(ids).size).toBe(2);
  });

  it.each([null, "text", { version: 2, objects: [] }, { version: 1 }])(
    "reports %j as unreadable, not as an empty layout",
    (raw) => expect(parseLayoutJson(raw)).toEqual({ ok: false }),
  );
});

describe("clipboard", () => {
  it("round-trips objects and ignores foreign text", () => {
    const objects = [makeObject("a")];
    expect(parseLayoutClipboard(serializeLayoutClipboard(objects))).toEqual(objects);
    expect(parseLayoutClipboard("hello")).toBeNull();
    expect(parseLayoutClipboard('{"wdpClipboard":1,"objects":[{"id":"x"}]}')).toBeNull();
  });
});

it("ships a demo layout that passes the same validation as saved data", () => {
  expect(layoutSnapshotSchema.safeParse(createDemoSnapshot()).success).toBe(true);
});
