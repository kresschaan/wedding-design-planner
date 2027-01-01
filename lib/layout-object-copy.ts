import type { CanvasObject } from "@/types/layout";

/**
 * Copies objects with fresh ids, moved by one shared offset so chair rings keep their shape.
 * Group and ring references are remapped onto the copies. A chair copied without its table
 * loses the ring link, otherwise re-running "Ring chairs" on the original would delete it.
 */
export function copyObjects(
  source: CanvasObject[],
  offset: number,
  relabel: (label: string) => string = (label) => label,
): CanvasObject[] {
  const newIds = new Map(source.map((o) => [o.id, crypto.randomUUID() as string]));
  const newGroups = new Map<string, string>();
  for (const { meta } of source) {
    if (meta.groupId && !newGroups.has(meta.groupId)) {
      newGroups.set(meta.groupId, crypto.randomUUID());
    }
  }
  return source.map((o) => ({
    ...o,
    id: newIds.get(o.id) ?? crypto.randomUUID(),
    x: o.x + offset,
    y: o.y + offset,
    label: relabel(o.label),
    meta: {
      ...o.meta,
      groupId: o.meta.groupId ? newGroups.get(o.meta.groupId) : undefined,
      chairRingForTableId: o.meta.chairRingForTableId
        ? newIds.get(o.meta.chairRingForTableId)
        : undefined,
    },
  }));
}
