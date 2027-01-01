import type { CanvasObject } from "@/types/layout";
import { isTableLikeType } from "@/types/layout";
import {
  minTableCenterDistancePx,
  tableChairEnvelopeRadiusPx,
} from "@/lib/reception-table-grid";

export { minTableCenterDistancePx, tableChairEnvelopeRadiusPx };

function tableCenter(o: CanvasObject): [number, number] {
  return [o.x + o.width / 2, o.y + o.height / 2];
}

/** @deprecated Use `tableChairEnvelopeRadiusPx` — kept as alias for callers. */
export function tableWithChairsOuterRadiusPx(table: CanvasObject, chairSpanPx: number): number {
  return tableChairEnvelopeRadiusPx(table, chairSpanPx);
}

/**
 * After a drag, nudge moved table-like objects so every pair meets `minTableCenterDistancePx`.
 * Only objects in `movedIds` are shifted (fixed tables stay put). Returns position updates.
 *
 * @param chairSpanPx Pass `chairSpanPxForLayout()` from `lib/layout-chair-span` so clearance matches 3D GLB chair width.
 */
export function resolveTableSpacingAfterDrag(
  objects: CanvasObject[],
  movedIds: readonly string[],
  chairSpanPx: number,
): { id: string; x: number; y: number }[] {
  const moved = new Set(movedIds);
  let next: CanvasObject[] = objects.map((o) => ({ ...o }));

  const write = (id: string, x: number, y: number) => {
    const i = next.findIndex((o) => o.id === id);
    if (i >= 0) next[i] = { ...next[i], x, y };
  };

  for (let iter = 0; iter < 10; iter++) {
    let changed = false;
    const tables = next.filter((o) => isTableLikeType(o.type) && !o.meta.locked);
    for (let i = 0; i < tables.length; i++) {
      for (let j = i + 1; j < tables.length; j++) {
        const Ai = next.findIndex((o) => o.id === tables[i].id);
        const Bj = next.findIndex((o) => o.id === tables[j].id);
        if (Ai < 0 || Bj < 0) continue;
        const A = next[Ai];
        const B = next[Bj];
        const aMov = moved.has(A.id);
        const bMov = moved.has(B.id);
        if (!aMov && !bMov) continue;

        const minD = minTableCenterDistancePx(A, B, chairSpanPx);
        const [ax, ay] = tableCenter(A);
        const [bx, by] = tableCenter(B);
        const dx = ax - bx;
        const dy = ay - by;
        const dist = Math.hypot(dx, dy);
        const ux = dist > 1e-6 ? dx / dist : 1;
        const uy = dist > 1e-6 ? dy / dist : 0;
        if (dist >= minD - 0.5) continue;

        const deficit = minD - dist;
        if (aMov && !bMov) {
          write(A.id, Math.max(0, A.x + ux * deficit), Math.max(0, A.y + uy * deficit));
          changed = true;
        } else if (!aMov && bMov) {
          write(B.id, Math.max(0, B.x - ux * deficit), Math.max(0, B.y - uy * deficit));
          changed = true;
        } else {
          const half = deficit / 2 + 0.5;
          write(A.id, Math.max(0, A.x + ux * half), Math.max(0, A.y + uy * half));
          write(B.id, Math.max(0, B.x - ux * half), Math.max(0, B.y - uy * half));
          changed = true;
        }
      }
    }
    if (!changed) break;
  }

  const updates: { id: string; x: number; y: number }[] = [];
  for (const o of objects) {
    const n = next.find((x) => x.id === o.id);
    if (n && (n.x !== o.x || n.y !== o.y)) updates.push({ id: n.id, x: n.x, y: n.y });
  }
  return updates;
}

/** When a table is nudged for spacing, move its auto ring chairs by the same delta. */
export function expandTableSpacingUpdatesWithRingChairs(
  objects: CanvasObject[],
  tableUpdates: { id: string; x: number; y: number }[],
): { id: string; x: number; y: number }[] {
  const origById = new Map(objects.map((o) => [o.id, o] as const));
  const out = new Map<string, { x: number; y: number }>();
  for (const u of tableUpdates) {
    out.set(u.id, { x: u.x, y: u.y });
    const prev = origById.get(u.id);
    if (!prev) continue;
    const dx = u.x - prev.x;
    const dy = u.y - prev.y;
    if (Math.abs(dx) < 1e-4 && Math.abs(dy) < 1e-4) continue;
    for (const o of objects) {
      if (o.meta.locked) continue;
      if (o.meta.chairRingForTableId === u.id) {
        out.set(o.id, {
          x: Math.max(0, o.x + dx),
          y: Math.max(0, o.y + dy),
        });
      }
    }
  }
  return [...out.entries()]
    .map(([id, pos]) => {
      const o = origById.get(id);
      if (!o || (o.x === pos.x && o.y === pos.y)) return null;
      return { id, x: pos.x, y: pos.y };
    })
    .filter((x): x is { id: string; x: number; y: number } => x !== null);
}
