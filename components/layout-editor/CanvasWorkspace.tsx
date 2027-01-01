"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { snapToLayoutGrid, useLayoutEditorStore } from "@/stores/layout-editor-store";
import { registerCanvasViewport } from "@/lib/canvas-viewport";
import { CanvasObjectView } from "./CanvasObject";
import { cn } from "@/lib/utils";
import type { ResizeEdge } from "@/lib/canvas-resize";
import {
  computeResizedRect,
  computeUniformSquareResize,
  isUniformScaleResizeType,
} from "@/lib/canvas-resize";
import { aabbIntersects, getObjectBoundingBox } from "@/lib/canvas-object-bounds";
import { expandDragIdsForGroups } from "@/lib/layout-groups";
import { findChairSlotSnapPosition, findChairSlotSnapPreview } from "@/lib/table-chair-slots";
import { chairRingSpanPxForVenue } from "@/lib/layout-chair-span";
import { notify } from "@/lib/notify";
import {
  expandTableSpacingUpdatesWithRingChairs,
  resolveTableSpacingAfterDrag,
} from "@/lib/table-spacing";
import { isCanvasObjectType, isTableLikeType } from "@/types/layout";

const RESIZE_MIN = 16;
/** Canvas px — below this, treat as click not a selection box. */
const MARQUEE_MIN_SIZE = 4;
/** Screen px the pointer must travel before a press counts as a drag or resize. */
const DRAG_THRESHOLD = 3;

function clientToCanvas(
  el: HTMLDivElement,
  clientX: number,
  clientY: number,
  canvasWidth: number,
  canvasHeight: number,
) {
  const r = el.getBoundingClientRect();
  const x = ((clientX - r.left) / r.width) * canvasWidth;
  const y = ((clientY - r.top) / r.height) * canvasHeight;
  return { x, y };
}

type ResizeSession = {
  id: string;
  edge: ResizeEdge;
  orig: { x: number; y: number; w: number; h: number };
  startPointerCanvasX: number;
  startPointerCanvasY: number;
  moved: boolean;
};

type DragSession = {
  ids: string[];
  primaryId: string;
  starts: Record<string, { x: number; y: number }>;
  offsetX: number;
  offsetY: number;
  clientX: number;
  clientY: number;
  /** False until the pointer passes the threshold, so a click never moves anything. */
  moved: boolean;
};

type MarqueeSession = {
  pointerId: number;
  sx: number;
  sy: number;
  cx: number;
  cy: number;
  additive: boolean;
};

export function CanvasWorkspace() {
  const helpId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragSession | null>(null);
  const resizeSessionRef = useRef<ResizeSession | null>(null);
  const marqueeSessionRef = useRef<MarqueeSession | null>(null);
  const marqueeListenersRef = useRef<{
    move: (e: PointerEvent) => void;
    up: (e: PointerEvent) => void;
  } | null>(null);

  const [marqueeUI, setMarqueeUI] = useState<MarqueeSession | null>(null);
  const [chairSlotPreview, setChairSlotPreview] = useState<{
    tableId: string;
    slotIndex: number;
    chairWidth: number;
    chairHeight: number;
  } | null>(null);

  const objects = useLayoutEditorStore((s) => s.document.objects);
  const selectedIds = useLayoutEditorStore((s) => s.selectedIds);
  const setManyObjectPositions = useLayoutEditorStore((s) => s.setManyObjectPositions);
  const addObjectFromType = useLayoutEditorStore((s) => s.addObjectFromType);
  const canvasWidth = useLayoutEditorStore((s) => s.canvasWidth);
  const canvasHeight = useLayoutEditorStore((s) => s.canvasHeight);
  const showGrid = useLayoutEditorStore((s) => s.showGrid);
  const zoom = useLayoutEditorStore((s) => s.zoom);
  const venueSetting = useLayoutEditorStore((s) => s.venueSetting);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  useEffect(
    () =>
      registerCanvasViewport(() => {
        const view = scrollRef.current?.getBoundingClientRect();
        const el = canvasRef.current;
        if (!view || !el) return null;
        const s = useLayoutEditorStore.getState();
        return clientToCanvas(
          el,
          view.left + view.width / 2,
          view.top + view.height / 2,
          s.canvasWidth,
          s.canvasHeight,
        );
      }),
    [],
  );

  useEffect(() => {
    return () => {
      // Switching to 3D mid-drag must not leave undo waiting for the gesture to end.
      useLayoutEditorStore.getState().endPointerGesture();
      const L = marqueeListenersRef.current;
      if (L) {
        window.removeEventListener("pointermove", L.move);
        window.removeEventListener("pointerup", L.up);
        window.removeEventListener("pointercancel", L.up);
        marqueeListenersRef.current = null;
      }
      marqueeSessionRef.current = null;
    };
  }, []);

  const teardownMarqueeListeners = useCallback(() => {
    const L = marqueeListenersRef.current;
    if (L) {
      window.removeEventListener("pointermove", L.move);
      window.removeEventListener("pointerup", L.up);
      window.removeEventListener("pointercancel", L.up);
      marqueeListenersRef.current = null;
    }
    marqueeSessionRef.current = null;
    setMarqueeUI(null);
  }, []);

  const finalizeMarquee = useCallback(() => {
    const session = marqueeSessionRef.current;
    if (!session) {
      teardownMarqueeListeners();
      return;
    }
    const minX = Math.min(session.sx, session.cx);
    const maxX = Math.max(session.sx, session.cx);
    const minY = Math.min(session.sy, session.cy);
    const maxY = Math.max(session.sy, session.cy);
    const w = maxX - minX;
    const h = maxY - minY;

    const st = useLayoutEditorStore.getState();

    if (w < MARQUEE_MIN_SIZE && h < MARQUEE_MIN_SIZE) {
      if (!session.additive) st.clearSelection();
      teardownMarqueeListeners();
      return;
    }

    const box = { minX, minY, maxX, maxY };
    const hitIds = st.document.objects
      .filter((o) => aabbIntersects(getObjectBoundingBox(o), box))
      .map((o) => o.id);

    if (hitIds.length === 0) {
      if (!session.additive) st.setSelectedIds([]);
      teardownMarqueeListeners();
      return;
    }

    st.setSelectedIds(session.additive ? [...st.selectedIds, ...hitIds] : hitIds);
    teardownMarqueeListeners();
  }, [teardownMarqueeListeners]);

  const selectObject = useCallback((id: string, additive: boolean) => {
    useLayoutEditorStore.getState().pickObject(id, additive);
  }, []);

  const onPointerDownObject = useCallback((e: React.PointerEvent<HTMLElement>, id: string) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    // preventDefault stops native focusing, which the keyboard shortcuts rely on.
    e.currentTarget.focus({ preventScroll: true });
    useLayoutEditorStore.getState().pickObject(id, e.metaKey || e.ctrlKey);
    const st = useLayoutEditorStore.getState();
    const clicked = st.document.objects.find((x) => x.id === id);
    const el = canvasRef.current;
    if (!clicked || clicked.meta.locked || !el) return;
    const dragIds = expandDragIdsForGroups(st.selectedIds, st.document.objects);
    if (!dragIds.includes(id)) return;

    const dragged = new Set(dragIds);
    const starts: DragSession["starts"] = {};
    for (const o of st.document.objects) {
      if (dragged.has(o.id)) starts[o.id] = { x: o.x, y: o.y };
    }
    const { x, y } = clientToCanvas(el, e.clientX, e.clientY, st.canvasWidth, st.canvasHeight);
    dragRef.current = {
      ids: dragIds,
      primaryId: id,
      starts,
      offsetX: x - clicked.x,
      offsetY: y - clicked.y,
      clientX: e.clientX,
      clientY: e.clientY,
      moved: false,
    };
    st.beginPointerGesture();
    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const onResizePointerDown = useCallback((e: React.PointerEvent, id: string, edge: ResizeEdge) => {
    if (e.button !== 0) return;
    const el = canvasRef.current;
    if (!el) return;
    const st = useLayoutEditorStore.getState();
    const o = st.document.objects.find((x) => x.id === id);
    if (!o || o.meta.locked) return;
    st.beginPointerGesture();
    const { x, y } = clientToCanvas(el, e.clientX, e.clientY, st.canvasWidth, st.canvasHeight);
    resizeSessionRef.current = {
      id,
      edge,
      orig: { x: o.x, y: o.y, w: o.width, h: o.height },
      startPointerCanvasX: x,
      startPointerCanvasY: y,
      moved: false,
    };

    const move = (ev: PointerEvent) => {
      const session = resizeSessionRef.current;
      const canvasEl = canvasRef.current;
      if (!session || !canvasEl) return;
      if (!session.moved) {
        const travel = Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY);
        if (travel < DRAG_THRESHOLD) return;
        session.moved = true;
      }
      const cur = useLayoutEditorStore.getState();
      const pos = clientToCanvas(
        canvasEl,
        ev.clientX,
        ev.clientY,
        cur.canvasWidth,
        cur.canvasHeight,
      );
      const dcx = pos.x - session.startPointerCanvasX;
      const dcy = pos.y - session.startPointerCanvasY;
      const obj = cur.document.objects.find((x) => x.id === session.id);
      if (!obj) return;
      const snap = cur.snapToGrid;

      if (isUniformScaleResizeType(obj.type)) {
        const raw = computeUniformSquareResize(session.edge, session.orig, dcx, dcy, RESIZE_MIN);
        const s = Math.max(RESIZE_MIN, snapToLayoutGrid(raw.w, snap));
        const cx = session.orig.x + session.orig.w / 2;
        const cy = session.orig.y + session.orig.h / 2;
        const px = snapToLayoutGrid(cx - s / 2, snap);
        const py = snapToLayoutGrid(cy - s / 2, snap);
        cur.updateObject(session.id, { x: px, y: py, width: s, height: s });
        return;
      }

      const next = computeResizedRect(session.edge, session.orig, dcx, dcy, RESIZE_MIN, RESIZE_MIN);
      cur.updateObject(session.id, {
        x: snapToLayoutGrid(next.x, snap),
        y: snapToLayoutGrid(next.y, snap),
        width: Math.max(RESIZE_MIN, snapToLayoutGrid(next.w, snap)),
        height: Math.max(RESIZE_MIN, snapToLayoutGrid(next.h, snap)),
      });
    };

    const up = () => {
      resizeSessionRef.current = null;
      useLayoutEditorStore.getState().endPointerGesture();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }, []);

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (resizeSessionRef.current) return;
      const drag = dragRef.current;
      const el = canvasRef.current;
      if (!drag || !el) return;
      if (!drag.moved) {
        const travel = Math.hypot(e.clientX - drag.clientX, e.clientY - drag.clientY);
        if (travel < DRAG_THRESHOLD) return;
        drag.moved = true;
      }
      const st = useLayoutEditorStore.getState();
      const { x, y } = clientToCanvas(el, e.clientX, e.clientY, st.canvasWidth, st.canvasHeight);
      const primary = drag.starts[drag.primaryId];
      const starts = Object.values(drag.starts);
      // Only the grabbed object snaps. The rest move by the same delta, otherwise a chair ring
      // would bend as each chair rounded to the grid on its own.
      const dx = Math.max(
        snapToLayoutGrid(x - drag.offsetX, st.snapToGrid) - primary.x,
        -Math.min(...starts.map((p) => p.x)),
      );
      const dy = Math.max(
        snapToLayoutGrid(y - drag.offsetY, st.snapToGrid) - primary.y,
        -Math.min(...starts.map((p) => p.y)),
      );
      setManyObjectPositions(
        drag.ids.map((oid) => ({
          id: oid,
          x: drag.starts[oid].x + dx,
          y: drag.starts[oid].y + dy,
        })),
      );
      if (drag.ids.length === 1) {
        const cur = useLayoutEditorStore.getState();
        const dragged = cur.document.objects.find((o) => o.id === drag.ids[0]);
        if (dragged?.type === "chair" && !dragged.meta.locked) {
          const p = findChairSlotSnapPreview(
            dragged,
            cur.document.objects,
            new Set(drag.ids),
            cur.venueSetting,
          );
          setChairSlotPreview(
            p
              ? {
                  tableId: p.tableId,
                  slotIndex: p.slotIndex,
                  chairWidth: dragged.width,
                  chairHeight: dragged.height,
                }
              : null,
          );
        } else {
          setChairSlotPreview(null);
        }
      } else {
        setChairSlotPreview(null);
      }
    },
    [setManyObjectPositions],
  );

  const endDrag = useCallback(() => {
    const drag = dragRef.current;
    if (drag?.moved) {
      let st = useLayoutEditorStore.getState();
      if (drag.ids.length === 1) {
        const chair = st.document.objects.find((o) => o.id === drag.ids[0]);
        if (chair?.type === "chair" && !chair.meta.locked) {
          const snapPos = findChairSlotSnapPosition(
            chair,
            st.document.objects,
            new Set(drag.ids),
            st.venueSetting,
          );
          if (snapPos) {
            st.updateObject(chair.id, {
              x: Math.max(0, snapPos.x),
              y: Math.max(0, snapPos.y),
            });
          }
        }
      }
      st = useLayoutEditorStore.getState();
      const draggedTableLike = drag.ids.some((id) => {
        const o = st.document.objects.find((x) => x.id === id);
        return Boolean(o && isTableLikeType(o.type) && !o.meta.locked);
      });
      if (draggedTableLike) {
        const chairSpanPx = chairRingSpanPxForVenue(st.venueSetting);
        const before = st.document.objects;
        let updates = resolveTableSpacingAfterDrag(before, drag.ids, chairSpanPx);
        if (updates.length > 0) {
          updates = expandTableSpacingUpdatesWithRingChairs(
            before,
            updates.map((u) => ({
              id: u.id,
              x: snapToLayoutGrid(u.x, st.snapToGrid),
              y: snapToLayoutGrid(u.y, st.snapToGrid),
            })),
          );
          let movedPx = 0;
          for (const u of updates) {
            const prev = before.find((o) => o.id === u.id);
            if (prev) movedPx += Math.hypot(u.x - prev.x, u.y - prev.y);
          }
          st.setManyObjectPositions(updates);
          if (movedPx > 4) {
            notify.info("Table spacing", {
              description: "Nudged tables to keep about an inch of walk space between chair rings.",
            });
          }
        }
      }
    }
    if (drag) useLayoutEditorStore.getState().endPointerGesture();
    dragRef.current = null;
    setChairSlotPreview(null);
  }, []);

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const type = e.dataTransfer.getData("application/x-wdp-type");
    if (!isCanvasObjectType(type)) return;
    const el = canvasRef.current;
    if (!el) return;
    const st = useLayoutEditorStore.getState();
    const { x, y } = clientToCanvas(el, e.clientX, e.clientY, st.canvasWidth, st.canvasHeight);
    addObjectFromType(type, { x, y });
  };

  const onCanvasPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      if (e.target !== e.currentTarget) return;
      const el = canvasRef.current;
      if (!el) return;

      if (marqueeListenersRef.current) {
        teardownMarqueeListeners();
      }

      const st = useLayoutEditorStore.getState();
      const { x, y } = clientToCanvas(el, e.clientX, e.clientY, st.canvasWidth, st.canvasHeight);
      const session: MarqueeSession = {
        pointerId: e.pointerId,
        sx: x,
        sy: y,
        cx: x,
        cy: y,
        additive: e.shiftKey,
      };
      marqueeSessionRef.current = session;
      setMarqueeUI(session);

      const move = (ev: PointerEvent) => {
        if (ev.pointerId !== session.pointerId) return;
        const canvasEl = canvasRef.current;
        if (!canvasEl || !marqueeSessionRef.current) return;
        const cur = useLayoutEditorStore.getState();
        const pos = clientToCanvas(
          canvasEl,
          ev.clientX,
          ev.clientY,
          cur.canvasWidth,
          cur.canvasHeight,
        );
        const s = marqueeSessionRef.current;
        s.cx = pos.x;
        s.cy = pos.y;
        setMarqueeUI({ ...s });
      };

      const up = (ev: PointerEvent) => {
        if (ev.pointerId !== session.pointerId) return;
        finalizeMarquee();
      };

      marqueeListenersRef.current = { move, up };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    },
    [finalizeMarquee, teardownMarqueeListeners],
  );

  return (
    <div
      ref={scrollRef}
      className="relative min-h-0 min-w-0 flex-1 overflow-auto rounded-xl border border-border/80 bg-muted/30 px-4 py-5 pb-20 pt-6 sm:px-8 sm:pb-24 sm:pt-8 [scrollbar-gutter:stable]"
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <p id={helpId} className="sr-only">
        Tab to an item and press Enter to select it. Arrow keys move the selection by one grid step,
        or by one pixel with Shift. Delete removes it. Escape clears the selection.
      </p>
      {/*
        w-max + min-w-full (and h-max + min-h-full) so scrollWidth/scrollHeight
        include the full scaled canvas — w-full alone capped the scroll box to the viewport
        and made the right/bottom edges unreachable without zooming out.
      */}
      <div className="flex h-max min-h-full w-max min-w-full items-center justify-center">
        <div
          className="relative shrink-0"
          style={{
            width: canvasWidth * zoom,
            height: canvasHeight * zoom,
          }}
        >
          <div
            ref={canvasRef}
            className={cn(
              "relative rounded-lg border border-dashed border-border bg-[#faf7f0] shadow-inner",
              showGrid &&
                "bg-[length:20px_20px] bg-[linear-gradient(to_right,rgba(0,0,0,.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,.04)_1px,transparent_1px)]",
            )}
            style={{
              width: canvasWidth,
              height: canvasHeight,
              transform: `scale(${zoom})`,
              transformOrigin: "top left",
            }}
            onPointerDown={onCanvasPointerDown}
            onDragOver={onDragOver}
            onDrop={onDrop}
            role="application"
            aria-label="Venue layout canvas"
            aria-describedby={helpId}
          >
            {objects.map((o) => (
              <CanvasObjectView
                key={o.id}
                obj={o}
                selected={selectedSet.has(o.id)}
                chairSlotPreview={chairSlotPreview?.tableId === o.id ? chairSlotPreview : null}
                onSelect={selectObject}
                venueSetting={venueSetting}
                onPointerDown={onPointerDownObject}
                onResizePointerDown={onResizePointerDown}
              />
            ))}
            {marqueeUI ? (
              <div className="pointer-events-none absolute inset-0 z-5" aria-hidden>
                <div
                  className="absolute border-2 border-dashed border-[oklch(0.52_0.14_264)] bg-[oklch(0.62_0.1_264/0.18)] shadow-sm"
                  style={{
                    left: Math.min(marqueeUI.sx, marqueeUI.cx),
                    top: Math.min(marqueeUI.sy, marqueeUI.cy),
                    width: Math.abs(marqueeUI.cx - marqueeUI.sx),
                    height: Math.abs(marqueeUI.cy - marqueeUI.sy),
                  }}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
