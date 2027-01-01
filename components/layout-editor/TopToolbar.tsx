"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { notify } from "@/lib/notify";
import { ArrowLeft, Box, LayoutGrid, Minus, Plus, Save, Sparkles } from "lucide-react";
import { useLayoutEditorStore } from "@/stores/layout-editor-store";
import type { LayoutSaver } from "@/lib/layout-saver";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CANVAS_PIXEL_BOUNDS } from "@/lib/canvas-size";
import { LAYOUT_AUTO_SAVE_INTERVAL_MINUTES } from "@/lib/layout-auto-save";
import {
  VENUE_DEFAULT_CANVAS,
  VENUE_PRESET_LABELS,
  initialLayoutDocumentForVenue,
  parseVenueSetting,
} from "@/lib/venue-settings";
import { VENUE_SETTINGS } from "@/types/layout";
import { NumberField } from "./NumberField";

interface TopToolbarProps {
  saver: LayoutSaver;
  exit: { href: string; label: string };
  /** False when the database predates the venue column, so the choice could not be stored. */
  savesVenueSetting: boolean;
}

export function TopToolbar({ saver, exit, savesVenueSetting }: TopToolbarProps) {
  const router = useRouter();
  const name = useLayoutEditorStore((s) => s.name);
  const setMeta = useLayoutEditorStore((s) => s.setMeta);
  const dirty = useLayoutEditorStore((s) => s.dirty);
  const isSaving = useLayoutEditorStore((s) => s.isSaving);
  const lastSavedAt = useLayoutEditorStore((s) => s.lastSavedAt);
  const lastError = useLayoutEditorStore((s) => s.lastError);
  const zoom = useLayoutEditorStore((s) => s.zoom);
  const setZoom = useLayoutEditorStore((s) => s.setZoom);
  const showGrid = useLayoutEditorStore((s) => s.showGrid);
  const snapToGrid = useLayoutEditorStore((s) => s.snapToGrid);
  const canvasWidth = useLayoutEditorStore((s) => s.canvasWidth);
  const canvasHeight = useLayoutEditorStore((s) => s.canvasHeight);
  const setCanvasSize = useLayoutEditorStore((s) => s.setCanvasSize);
  const venueName = useLayoutEditorStore((s) => s.venueName);
  const location = useLayoutEditorStore((s) => s.location);
  const venueSetting = useLayoutEditorStore((s) => s.venueSetting);
  const editorDisplayMode = useLayoutEditorStore((s) => s.editorDisplayMode);
  const setEditorDisplayMode = useLayoutEditorStore((s) => s.setEditorDisplayMode);
  const loadDocument = useLayoutEditorStore((s) => s.loadDocument);

  const replaceWithTemplate = () => {
    const label = VENUE_PRESET_LABELS[venueSetting].title;
    const ok = window.confirm(
      `Replace everything on this canvas with the ${label} sample template? Your current items will be cleared (you can undo with ⌘/Ctrl+Z).`,
    );
    if (!ok) return;
    loadDocument(
      initialLayoutDocumentForVenue(venueSetting, true),
      VENUE_DEFAULT_CANVAS[venueSetting],
    );
    notify.success(`Loaded the ${label} sample template`);
  };

  /** Finish saving before leaving, and ask if that did not work. */
  const leaveEditor = async () => {
    const saved = await saver.flush();
    if (
      saved ||
      window.confirm("Your latest changes could not be saved. Leave the editor anyway?")
    ) {
      router.push(exit.href);
    }
  };

  const savedLabel = lastSavedAt
    ? new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(lastSavedAt))
    : "Never";

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-border/80 bg-card/60 px-4 py-3 backdrop-blur">
      <Link
        href={exit.href}
        onNavigate={(e) => {
          if (!dirty && !isSaving) return;
          e.preventDefault();
          void leaveEditor();
        }}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "inline-flex gap-2")}
      >
        <ArrowLeft className="size-4" aria-hidden />
        {exit.label}
      </Link>
      <Separator orientation="vertical" className="hidden h-8 sm:block" />
      <div className="flex min-w-[200px] flex-1 flex-col gap-1">
        <label className="sr-only" htmlFor="layout-name">
          Layout name
        </label>
        <Input
          id="layout-name"
          value={name}
          maxLength={200}
          onChange={(e) => setMeta({ name: e.target.value })}
          className="h-9 max-w-md border-transparent bg-transparent text-base font-semibold shadow-none focus-visible:ring-1"
        />
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>
            {venueName} · {location}
          </span>
          <label className="sr-only" htmlFor="toolbar-venue-setting">
            Venue setting
          </label>
          {savesVenueSetting ? (
            <select
              id="toolbar-venue-setting"
              className="h-8 max-w-[11rem] rounded-md border border-border bg-background px-2 text-xs text-foreground shadow-sm"
              value={venueSetting}
              onChange={(e) => setMeta({ venueSetting: parseVenueSetting(e.target.value) })}
            >
              {VENUE_SETTINGS.map((v) => (
                <option key={v} value={v}>
                  {VENUE_PRESET_LABELS[v].title}
                </option>
              ))}
            </select>
          ) : null}
          {dirty ? (
            <Badge variant="secondary" className="gap-1">
              <Sparkles className="size-3" aria-hidden />
              Unsaved changes
            </Badge>
          ) : (
            <Badge variant="outline">Saved · {savedLabel}</Badge>
          )}
          <span className="text-muted-foreground/80" title="Background save interval">
            Auto-save ~{LAYOUT_AUTO_SAVE_INTERVAL_MINUTES} min
          </span>
          {isSaving ? <span role="status">Saving…</span> : null}
          {lastError ? (
            <span role="alert" className="text-destructive">
              {lastError}
            </span>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div
          className="flex items-center rounded-md border border-border bg-background p-0.5"
          role="group"
          aria-label="Editor view"
        >
          <Button
            type="button"
            variant={editorDisplayMode === "floor_plan" ? "secondary" : "ghost"}
            size="sm"
            className="h-8 gap-1.5 rounded-sm px-2.5 shadow-none"
            onClick={() => setEditorDisplayMode("floor_plan")}
            aria-pressed={editorDisplayMode === "floor_plan"}
          >
            <LayoutGrid className="size-4 shrink-0" aria-hidden />
            <span className="hidden sm:inline">Floor plan</span>
          </Button>
          <Button
            type="button"
            variant={editorDisplayMode === "ballroom_3d" ? "secondary" : "ghost"}
            size="sm"
            className="h-8 gap-1.5 rounded-sm px-2.5 shadow-none"
            onClick={() => setEditorDisplayMode("ballroom_3d")}
            aria-pressed={editorDisplayMode === "ballroom_3d"}
          >
            <Box className="size-4 shrink-0" aria-hidden />
            <span className="hidden sm:inline">3D ballroom</span>
          </Button>
        </div>
        <div
          className={cn(
            "flex items-center rounded-md border border-border bg-background",
            editorDisplayMode !== "floor_plan" && "pointer-events-none opacity-45",
          )}
          title={
            editorDisplayMode !== "floor_plan"
              ? "Canvas zoom applies in floor plan view"
              : undefined
          }
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-none"
            onClick={() => setZoom(zoom - 0.1)}
            aria-label="Zoom out"
          >
            <Minus className="size-4" />
          </Button>
          <span className="min-w-[3.5rem] text-center text-xs tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-none"
            onClick={() => setZoom(zoom + 0.1)}
            aria-label="Zoom in"
          >
            <Plus className="size-4" />
          </Button>
        </div>
        <div
          className={cn(
            "hidden items-center gap-1.5 sm:flex",
            editorDisplayMode !== "floor_plan" && "pointer-events-none opacity-45",
          )}
          title={`Canvas page size in pixels (${CANVAS_PIXEL_BOUNDS.min}–${CANVAS_PIXEL_BOUNDS.max}). Same as Canvas → Dimensions.`}
        >
          <span className="text-xs font-medium text-muted-foreground">Page</span>
          <label className="sr-only" htmlFor="toolbar-canvas-w">
            Canvas width
          </label>
          <NumberField
            id="toolbar-canvas-w"
            min={CANVAS_PIXEL_BOUNDS.min}
            max={CANVAS_PIXEL_BOUNDS.max}
            step={1}
            inputMode="numeric"
            className="h-8 w-[4.25rem] px-2 text-xs tabular-nums"
            value={canvasWidth}
            disabled={editorDisplayMode !== "floor_plan"}
            onValueChange={(w = canvasWidth) => setCanvasSize(w, canvasHeight)}
          />
          <span className="text-xs text-muted-foreground">×</span>
          <label className="sr-only" htmlFor="toolbar-canvas-h">
            Canvas height
          </label>
          <NumberField
            id="toolbar-canvas-h"
            min={CANVAS_PIXEL_BOUNDS.min}
            max={CANVAS_PIXEL_BOUNDS.max}
            step={1}
            inputMode="numeric"
            className="h-8 w-[4.25rem] px-2 text-xs tabular-nums"
            value={canvasHeight}
            disabled={editorDisplayMode !== "floor_plan"}
            onValueChange={(h = canvasHeight) => setCanvasSize(canvasWidth, h)}
          />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            type="button"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            Canvas
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Workspace</DropdownMenuLabel>
              <DropdownMenuCheckboxItem
                checked={showGrid}
                onCheckedChange={(v) => useLayoutEditorStore.setState({ showGrid: v })}
              >
                Show grid
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={snapToGrid}
                onCheckedChange={(v) => useLayoutEditorStore.setState({ snapToGrid: v })}
              >
                Snap to grid
              </DropdownMenuCheckboxItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Template</DropdownMenuLabel>
              <DropdownMenuItem onClick={replaceWithTemplate}>
                Replace with {VENUE_PRESET_LABELS[venueSetting].title} sample
              </DropdownMenuItem>
              <p className="px-2 pb-1 text-xs text-muted-foreground">
                Loads the latest starter layout for this venue (altar, pews, tables…). Clears the
                current canvas; undo with ⌘/Ctrl+Z.
              </p>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <p className="px-2 pb-1 text-xs text-muted-foreground">
              Drag on empty canvas to draw a selection box (Shift adds). Multi-select: ⌘/Ctrl+click.
              Keys (when not in a field): arrows move the selection (⇧ for 1 px), ⌘Z undo, ⇧⌘Z redo,
              ⌘C copy, ⌘V paste, Delete removes selection, Esc clears selection.
            </p>
            <DropdownMenuSeparator />
            <div className="space-y-2 px-2 py-1.5">
              <p className="text-xs text-muted-foreground">
                Dimensions (px). The page grows automatically when items approach an edge; max{" "}
                {CANVAS_PIXEL_BOUNDS.max}.
              </p>
              <div className="flex gap-2">
                <NumberField
                  aria-label="Canvas width"
                  min={CANVAS_PIXEL_BOUNDS.min}
                  max={CANVAS_PIXEL_BOUNDS.max}
                  step={1}
                  inputMode="numeric"
                  value={canvasWidth}
                  onValueChange={(w = canvasWidth) => setCanvasSize(w, canvasHeight)}
                />
                <NumberField
                  aria-label="Canvas height"
                  min={CANVAS_PIXEL_BOUNDS.min}
                  max={CANVAS_PIXEL_BOUNDS.max}
                  step={1}
                  inputMode="numeric"
                  value={canvasHeight}
                  onValueChange={(h = canvasHeight) => setCanvasSize(canvasWidth, h)}
                />
              </div>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          type="button"
          onClick={() => void saver.save("manual")}
          disabled={isSaving || !dirty}
        >
          <Save className="mr-2 size-4" aria-hidden />
          Save now
        </Button>
      </div>
    </header>
  );
}
