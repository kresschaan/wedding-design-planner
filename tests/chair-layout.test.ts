import { describe, expect, it } from "vitest";
import { buildChairRing } from "@/lib/chair-ring-objects";
import { resolveTableSpacingAfterDrag } from "@/lib/table-spacing";
import { minTableCenterDistancePx } from "@/lib/reception-table-grid";
import type { CanvasObject } from "@/types/layout";
import { makeObject } from "./helpers";

const center = (o: CanvasObject) => [o.x + o.width / 2, o.y + o.height / 2] as const;
const distance = (a: CanvasObject, b: CanvasObject) => {
  const [ax, ay] = center(a);
  const [bx, by] = center(b);
  return Math.hypot(ax - bx, ay - by);
};
const roundTable = (id: string, x: number) =>
  makeObject(id, {
    type: "round_table",
    x,
    y: 400,
    width: 140,
    height: 140,
    meta: { seatCount: 8 },
  });

describe("buildChairRing", () => {
  it.each([1, 6, 8, 12])("places %i chairs evenly around a round table", (count) => {
    const table = roundTable("t", 500);
    const chairs = buildChairRing(table, count, "ballroom", { width: 1200, height: 900 }, "g");
    expect(chairs).toHaveLength(count);
    const distances = chairs.map((chair) => distance(chair, table));
    // Positions are rounded to whole pixels.
    expect(Math.max(...distances) - Math.min(...distances)).toBeLessThan(2);
    expect(Math.min(...distances)).toBeGreaterThan(table.width / 2);
  });
});

describe("resolveTableSpacingAfterDrag", () => {
  it("moves only the dragged table until both rings have room", () => {
    const fixed = roundTable("fixed", 400);
    const dragged = roundTable("dragged", 450);
    const updates = resolveTableSpacingAfterDrag([fixed, dragged], ["dragged"], 44);
    expect(updates.map((u) => u.id)).toEqual(["dragged"]);
    expect(distance(fixed, { ...dragged, ...updates[0] })).toBeGreaterThanOrEqual(
      minTableCenterDistancePx(fixed, dragged, 44) - 1,
    );
  });

  it("changes nothing when tables are already apart", () => {
    const tables = [roundTable("a", 0), roundTable("b", 2000)];
    expect(resolveTableSpacingAfterDrag(tables, ["b"], 44)).toEqual([]);
  });
});
