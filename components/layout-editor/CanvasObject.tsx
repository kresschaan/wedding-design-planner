"use client";

import { memo } from "react";
import { Lock } from "lucide-react";
import type { CanvasObject as CanvasObjectModel, VenueSetting } from "@/types/layout";
import { isTableLikeType } from "@/types/layout";
import { chairRingEnvelopeRadiusPx } from "@/lib/chair-ring-layout";
import { chairRingSpanPxForVenue } from "@/lib/layout-chair-span";
import { cn } from "@/lib/utils";
import type { ResizeEdge } from "@/lib/canvas-resize";
import {
  TopDownChair,
  MiniTree,
  IconFlowerStand,
  IconGift,
  IconCake,
  IconSpeaker,
  IconScreen,
  IconDoor,
  IconSofa,
  IconBar,
  IconBooth,
} from "./canvas-object-icons";
import { TableChairSlotMarkers } from "./table-chair-slot-markers";

function humanizeType(type: string): string {
  return type
    .replaceAll("_", " ")
    .split(" ")
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

/** Readable title + optional subtitle. Round tables: caption above so it does not sit in the chair ring. */
function ObjectCaption({ obj, venue }: { obj: CanvasObjectModel; venue: VenueSetting }) {
  const title = obj.label?.trim() || humanizeType(obj.type);
  let subtitle: string | undefined;
  if (obj.type === "chair") {
    subtitle = obj.meta.guestName?.trim() || undefined;
  } else if (isTableLikeType(obj.type)) {
    subtitle = `Seats ${obj.meta.seatCount ?? "—"}`;
  }
  const maxW = Math.max(obj.width, 120);
  const captionAbove = obj.type === "round_table";
  const ringOverhang =
    captionAbove && (obj.meta.seatCount ?? 0) > 0
      ? chairRingEnvelopeRadiusPx(obj, chairRingSpanPxForVenue(venue)) - obj.height / 2
      : 0;

  return (
    <div
      className={cn(
        "pointer-events-none absolute left-1/2 z-10 flex max-w-[min(20rem,calc(100vw-2rem))] -translate-x-1/2 flex-col items-center gap-1.5 px-2 text-center break-words hyphens-auto",
        captionAbove ? "bottom-full" : "top-full mt-3",
      )}
      style={{ maxWidth: maxW, marginBottom: captionAbove ? ringOverhang + 8 : undefined }}
    >
      <span
        className={cn(
          "text-base leading-snug font-semibold tracking-tight text-[#0f172a] [text-shadow:0_1px_0_rgba(255,255,255,0.95)]",
          title.split(/\s+/).length <= 2 && title.length <= 22 && "whitespace-nowrap",
        )}
      >
        {title}
      </span>
      {subtitle ? (
        <span className="text-sm leading-snug font-medium text-[#334155]">{subtitle}</span>
      ) : null}
    </div>
  );
}

export type ChairSlotPreview = {
  tableId: string;
  slotIndex: number;
  chairWidth: number;
  chairHeight: number;
};

/** Renders outside the clipped table frame so ring slots (beyond the bbox) stay visible. */
function tableChairSlotOverlay(
  table: CanvasObjectModel,
  slotHighlight: number | null,
  chairSlotPreview: ChairSlotPreview | null,
  venueSetting: VenueSetting,
) {
  return (
    <TableChairSlotMarkers
      table={table}
      highlightIndex={slotHighlight}
      chairWidth={chairSlotPreview?.chairWidth}
      chairHeight={chairSlotPreview?.chairHeight}
      venueSetting={venueSetting}
    />
  );
}

interface CanvasObjectProps {
  obj: CanvasObjectModel;
  selected: boolean;
  onSelect: (id: string, additive: boolean) => void;
  onPointerDown: (e: React.PointerEvent<HTMLElement>, id: string) => void;
  onResizePointerDown?: (e: React.PointerEvent, id: string, edge: ResizeEdge) => void;
  /** While dragging a chair, highlights the nearest free seat slot on this table (if id matches). */
  chairSlotPreview?: ChairSlotPreview | null;
  venueSetting?: VenueSetting;
}

const RESIZE_EDGES: { edge: ResizeEdge; className: string; cursor: string }[] = [
  {
    edge: "nw",
    className: "left-0 top-0 -translate-x-1/2 -translate-y-1/2",
    cursor: "cursor-nwse-resize",
  },
  {
    edge: "n",
    className: "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2",
    cursor: "cursor-ns-resize",
  },
  {
    edge: "ne",
    className: "right-0 top-0 translate-x-1/2 -translate-y-1/2",
    cursor: "cursor-nesw-resize",
  },
  {
    edge: "e",
    className: "right-0 top-1/2 translate-x-1/2 -translate-y-1/2",
    cursor: "cursor-ew-resize",
  },
  {
    edge: "se",
    className: "right-0 bottom-0 translate-x-1/2 translate-y-1/2",
    cursor: "cursor-nwse-resize",
  },
  {
    edge: "s",
    className: "left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2",
    cursor: "cursor-ns-resize",
  },
  {
    edge: "sw",
    className: "left-0 bottom-0 -translate-x-1/2 translate-y-1/2",
    cursor: "cursor-nesw-resize",
  },
  {
    edge: "w",
    className: "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2",
    cursor: "cursor-ew-resize",
  },
];

function ObjectResizeHandles({
  onPointerDown,
}: {
  onPointerDown: (e: React.PointerEvent, edge: ResizeEdge) => void;
}) {
  return (
    <>
      {RESIZE_EDGES.map(({ edge, className, cursor }) => (
        <button
          key={edge}
          type="button"
          tabIndex={-1}
          aria-label={`Resize from ${edge}`}
          className={cn(
            "pointer-events-auto absolute z-30 h-3.5 w-3.5 rounded-sm border-2 border-[#172554] bg-white shadow-md",
            "touch-manipulation hover:bg-amber-50 active:bg-amber-100",
            cursor,
            className,
          )}
          onPointerDown={(e) => onPointerDown(e, edge)}
        />
      ))}
    </>
  );
}

/** Shared “planner toy” look: comic outline, stacked shadow, saturated fills. */
const cartoonFrame = cn(
  "absolute select-none touch-none overflow-hidden",
  "border-[3px] border-[#172554]",
  "shadow-[0_5px_0_rgba(23,37,84,0.12),0_12px_28px_rgba(15,23,42,0.1)]",
);

/** Selection halo — warm champagne, matches login primary (not neon fuchsia). */
const selectedRing = cn(
  "ring-[2.5px] ring-[oklch(0.78_0.055_78)] ring-offset-[4px] ring-offset-[#faf7f0]",
);

/** Memoised: dragging one object re-renders that object, not the whole seating plan. */
export const CanvasObjectView = memo(function CanvasObjectView({
  obj,
  selected,
  onSelect,
  onPointerDown,
  onResizePointerDown,
  chairSlotPreview = null,
  venueSetting = "ballroom",
}: CanvasObjectProps) {
  const slotHighlight =
    chairSlotPreview && chairSlotPreview.tableId === obj.id ? chairSlotPreview.slotIndex : null;

  const wrap = (
    inner: React.ReactNode,
    aria: string,
    className?: string,
    extraStyle?: React.CSSProperties,
    opts?: {
      useColorFill?: boolean;
      noExternalCaption?: boolean;
      /** Drawn above the frame; use for overlays that extend past `overflow-hidden` (e.g. chair rings). */
      slotOverlay?: React.ReactNode;
    },
  ) => {
    const useFill = opts?.useColorFill !== false;
    const showCaption = !opts?.noExternalCaption;
    const innerFill: React.CSSProperties = {
      ...(useFill ? { backgroundColor: obj.color } : {}),
      ...extraStyle,
    };
    const shell: React.CSSProperties = {
      left: obj.x,
      top: obj.y,
      width: obj.width,
      height: obj.height,
      transform: `rotate(${obj.rotation}deg)`,
      transformOrigin: "center center",
    };
    return (
      <div
        className={cn(
          "absolute touch-none select-none overflow-visible focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#172554]",
          selected && selectedRing,
          obj.meta.locked && "opacity-[0.97]",
        )}
        style={shell}
        title={
          obj.meta.locked
            ? "Position locked — choose Unlock in the Properties panel to move or resize."
            : undefined
        }
        onPointerDown={(e) => onPointerDown(e, obj.id)}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
          e.preventDefault();
          onSelect(obj.id, e.metaKey || e.ctrlKey);
        }}
        role="button"
        tabIndex={0}
        aria-pressed={selected}
        aria-label={obj.meta.locked ? `${aria} (locked)` : aria}
      >
        <div className={cn(cartoonFrame, "relative h-full w-full", className)} style={innerFill}>
          {inner}
        </div>
        {opts?.slotOverlay ? (
          <div className="pointer-events-none absolute inset-0 z-20 overflow-visible">
            {opts.slotOverlay}
          </div>
        ) : null}
        {obj.meta.locked ? (
          <div
            className="pointer-events-none absolute -right-1 -top-1 z-20 flex h-8 w-8 items-center justify-center rounded-full border-2 border-amber-900 bg-gradient-to-b from-amber-100 to-amber-300 text-amber-950 shadow-md ring-2 ring-white/90"
            aria-hidden
          >
            <Lock className="h-4 w-4" strokeWidth={2.4} />
          </div>
        ) : null}
        {showCaption ? <ObjectCaption obj={obj} venue={venueSetting} /> : null}
        {selected && onResizePointerDown && !obj.meta.locked ? (
          <ObjectResizeHandles
            onPointerDown={(e, edge) => {
              e.stopPropagation();
              e.preventDefault();
              onResizePointerDown(e, obj.id, edge);
            }}
          />
        ) : null}
      </div>
    );
  };

  switch (obj.type) {
    case "round_table":
      return wrap(
        <>
          <div
            className="pointer-events-none absolute inset-[8%] rounded-full border-[2.5px] border-[#172554]/15 bg-gradient-to-br from-white/55 to-amber-50/25"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-[22%] rounded-full border-2 border-dashed border-[#172554]/12 bg-white/20"
            aria-hidden
          />
        </>,
        `Round table ${obj.label}`,
        "rounded-full",
        undefined,
        { slotOverlay: tableChairSlotOverlay(obj, slotHighlight, chairSlotPreview, venueSetting) },
      );

    case "sweetheart_table":
      return wrap(
        <>
          <div
            className="pointer-events-none absolute inset-x-[8%] top-[12%] h-[38%] rounded-t-full border-[2.5px] border-rose-900/25 bg-gradient-to-b from-rose-50/80 to-rose-200/35"
            aria-hidden
          />
        </>,
        `Sweetheart table ${obj.label}`,
        "rounded-2xl rounded-t-[48px]",
        undefined,
        { slotOverlay: tableChairSlotOverlay(obj, slotHighlight, chairSlotPreview, venueSetting) },
      );

    case "rectangular_table":
      return wrap(<></>, `Rectangular table ${obj.label}`, "rounded-2xl", undefined, {
        slotOverlay: tableChairSlotOverlay(obj, slotHighlight, chairSlotPreview, venueSetting),
      });

    case "buffet_table":
    case "dessert_table":
    case "registration_table":
    case "gift_table":
    case "bar_area": {
      const deco =
        obj.type === "dessert_table" ? (
          <IconCake />
        ) : obj.type === "gift_table" ? (
          <IconGift />
        ) : obj.type === "bar_area" ? (
          <IconBar />
        ) : null;
      return wrap(
        <>
          {deco ? (
            <div className="pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center [&_svg]:h-[58%] [&_svg]:w-[58%]">
              {deco}
            </div>
          ) : null}
        </>,
        `${humanizeType(obj.type)} ${obj.label}`,
        "rounded-2xl",
        undefined,
        { slotOverlay: tableChairSlotOverlay(obj, slotHighlight, chairSlotPreview, venueSetting) },
      );
    }

    case "chair": {
      const guest = obj.meta.guestName?.trim();
      const labelPart = obj.label?.trim() ? `, ${obj.label.trim()}` : "";
      const aria = guest ? `Chair${labelPart}, ${guest}` : `Chair${labelPart}`;
      const hideCaption = !obj.label?.trim() && !guest;
      return wrap(
        <div className="relative flex h-full w-full items-center justify-center rounded-xl bg-gradient-to-b from-[#fffdf8] via-amber-50/95 to-[#f5edd8]">
          <div className="relative z-10 flex h-[82%] w-[82%] items-center justify-center drop-shadow-sm">
            <TopDownChair accent={obj.color} />
          </div>
        </div>,
        aria,
        "rounded-xl",
        { backgroundColor: "#fef9c3" },
        { noExternalCaption: hideCaption },
      );
    }

    case "stage":
      return wrap(
        <>
          <div
            className="pointer-events-none absolute inset-x-3 top-2 h-3 rounded-md bg-white/25 shadow-inner"
            aria-hidden
          />
        </>,
        `Stage ${obj.label}`,
        "rounded-2xl bg-gradient-to-b from-indigo-500 via-slate-700 to-slate-900",
        undefined,
        { useColorFill: false },
      );

    case "dance_floor":
      return wrap(
        <>
          <div
            className="pointer-events-none absolute inset-2 rounded-xl border-2 border-dashed border-violet-400/70 bg-violet-50/30"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(45deg, #7c3aed, #7c3aed 5px, transparent 5px, transparent 10px)",
            }}
            aria-hidden
          />
        </>,
        `Dance floor ${obj.label}`,
        "rounded-2xl border-dashed border-violet-600/55 bg-gradient-to-br from-violet-50 via-fuchsia-50 to-amber-50",
        { backgroundColor: "#f5f3ff" },
      );

    case "aisle":
      return wrap(
        <div className="flex h-full items-center justify-center">
          <div className="h-[72%] w-1.5 rounded-full bg-stone-400/90 shadow-inner" aria-hidden />
        </div>,
        `Aisle ${obj.label}`,
        "rounded-xl border-dashed border-slate-500/40 bg-stone-100/80",
      );

    case "ceremony_arch":
      return wrap(
        <>
          <svg
            className="pointer-events-none absolute inset-2 text-emerald-900"
            viewBox="0 0 100 44"
            preserveAspectRatio="none"
            aria-hidden
          >
            <path
              d="M8 40 Q50 4 92 40"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <circle cx="50" cy="18" r="6" fill="#f9a8d4" stroke="#14532d" strokeWidth="2" />
          </svg>
        </>,
        `Arch ${obj.label}`,
        "rounded-2xl bg-gradient-to-b from-emerald-200 to-teal-300",
        { backgroundColor: "#a7f3d0" },
      );

    case "text_label":
      return wrap(
        <p
          className="flex h-full min-h-0 w-full items-center justify-center overflow-visible px-2 text-center text-sm leading-snug font-semibold tracking-wide text-balance drop-shadow-sm sm:text-base"
          style={{ color: obj.color }}
        >
          {obj.label}
        </p>,
        `Label ${obj.label}`,
        "overflow-visible rounded-xl border-transparent bg-transparent shadow-none",
        {
          backgroundColor: "transparent",
          boxShadow: "none",
          borderColor: "transparent",
        },
        { useColorFill: false, noExternalCaption: true },
      );

    case "reserved_area":
      return wrap(
        <>
          <div className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[repeating-linear-gradient(-45deg,rgba(251,191,36,0.25),rgba(251,191,36,0.25)_10px,transparent_10px,transparent_20px)]" />
        </>,
        `Reserved ${obj.label}`,
        "rounded-2xl border-amber-800/50 bg-amber-50/90",
      );

    case "photo_booth":
      return wrap(
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-violet-200 to-violet-400">
          <IconBooth />
        </div>,
        `Photo booth ${obj.label}`,
        "rounded-2xl",
        undefined,
        { useColorFill: false },
      );

    case "speaker":
      return wrap(
        <div className="flex h-full w-full items-center justify-center rounded-xl bg-gradient-to-b from-slate-200 to-slate-400">
          <IconSpeaker />
        </div>,
        `Speaker ${obj.label}`,
        "rounded-2xl",
        undefined,
        { useColorFill: false },
      );

    case "projector_screen":
      return wrap(
        <div className="flex h-full w-full min-w-0 items-center justify-center gap-2 bg-gradient-to-b from-slate-100 to-slate-300 px-2">
          <div className="flex h-[72%] max-h-[26px] w-10 shrink-0 items-center justify-center [&_svg]:h-full [&_svg]:w-full">
            <IconScreen />
          </div>
          <span className="min-w-0 truncate text-[11px] font-semibold leading-tight tracking-wide text-slate-900 sm:text-xs">
            {obj.label?.trim() || "Screen"}
          </span>
        </div>,
        `Screen ${obj.label}`,
        "rounded-lg",
        undefined,
        { useColorFill: false, noExternalCaption: true },
      );

    case "plant_decor":
    case "flower_stand":
      return wrap(
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-sky-50 to-emerald-50">
          {obj.type === "flower_stand" ? <IconFlowerStand /> : <MiniTree />}
        </div>,
        `${obj.type === "flower_stand" ? "Flower stand" : "Plant decor"} ${obj.label}`,
        "rounded-2xl",
        { backgroundColor: "#d9f99d" },
      );

    case "entrance":
      return wrap(
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-emerald-200 to-emerald-400">
          <IconDoor tone="in" />
        </div>,
        `Entrance ${obj.label}`,
        "rounded-2xl",
        undefined,
        { useColorFill: false },
      );

    case "exit":
      return wrap(
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-amber-200 to-amber-400">
          <IconDoor tone="out" />
        </div>,
        `Exit ${obj.label}`,
        "rounded-2xl",
        undefined,
        { useColorFill: false },
      );

    case "lounge_sofa":
      return wrap(
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-violet-100 to-violet-300">
          <IconSofa />
        </div>,
        `Lounge ${obj.label}`,
        "rounded-2xl",
        undefined,
        { useColorFill: false },
      );

    case "church_pew":
      return wrap(
        <div className="relative h-full w-full overflow-hidden rounded-md border-2 border-[#422006] bg-gradient-to-b from-amber-100 via-amber-300 to-amber-700">
          <svg
            viewBox="0 0 120 20"
            className="h-full w-full opacity-90"
            preserveAspectRatio="none"
            aria-hidden
          >
            <line
              x1="6"
              y1="7"
              x2="114"
              y2="7"
              stroke="#422006"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <line
              x1="6"
              y1="13"
              x2="114"
              y2="13"
              stroke="#422006"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </div>,
        `Church pew ${obj.label}`,
        "rounded-md",
      );

    case "altar":
      return wrap(
        <div className="relative h-full w-full overflow-hidden rounded-md border-2 border-[#7a1f2b]/60 bg-linear-to-b from-stone-50 to-stone-200">
          <svg
            viewBox="0 0 120 60"
            className="h-full w-full"
            preserveAspectRatio="none"
            aria-hidden
          >
            <rect
              x="14"
              y="26"
              width="92"
              height="28"
              rx="2"
              fill="#f7f3ea"
              stroke="#7a1f2b"
              strokeWidth="1.6"
            />
            <rect
              x="46"
              y="32"
              width="28"
              height="22"
              fill="#b7c3ad"
              stroke="#7a1f2b"
              strokeWidth="1"
            />
            <line x1="60" y1="6" x2="60" y2="26" stroke="#caa15a" strokeWidth="2.4" />
            <line x1="52" y1="12" x2="68" y2="12" stroke="#caa15a" strokeWidth="2.4" />
          </svg>
        </div>,
        `Altar ${obj.label}`,
        "rounded-md",
      );

    case "outdoor_tent":
      return wrap(
        <div className="relative h-full w-full overflow-hidden rounded-xl border-2 border-amber-900/45 bg-[repeating-linear-gradient(118deg,#fffbeb_0px,#fffbeb_10px,#fde68a_10px,#fde68a_20px)]">
          <div
            className="absolute inset-x-[8%] top-0 h-[26%] bg-amber-50/95"
            style={{ clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)" }}
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 top-[22%] border-t-2 border-amber-900/35"
            aria-hidden
          />
        </div>,
        `Tent ${obj.label}`,
        "rounded-xl",
      );

    case "garden_arbor":
      return wrap(
        <div className="relative h-full w-full overflow-hidden rounded-lg border-2 border-green-900/35 bg-gradient-to-b from-lime-50 to-emerald-200">
          <svg
            viewBox="0 0 100 72"
            className="h-full w-full"
            preserveAspectRatio="none"
            aria-hidden
          >
            <rect x="10" y="18" width="9" height="52" rx="1" fill="#365314" />
            <rect x="81" y="18" width="9" height="52" rx="1" fill="#365314" />
            <path
              d="M6 22 Q50 4 94 22"
              fill="none"
              stroke="#166534"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path d="M12 24 L88 24" stroke="#15803d" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M18 28 L82 28" stroke="#22c55e" strokeWidth="1" strokeOpacity="0.5" />
          </svg>
        </div>,
        `Garden arbor ${obj.label}`,
        "rounded-lg",
      );

    default:
      return wrap(
        <div className="h-full w-full rounded-[inherit] bg-muted/40" aria-hidden />,
        `${obj.type} ${obj.label}`,
        "rounded-2xl",
      );
  }
});
