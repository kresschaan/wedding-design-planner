"use client";

import { useId, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useLayoutEditorStore } from "@/stores/layout-editor-store";
import {
  MAX_GUEST_NAME_LENGTH,
  MAX_GUESTS_PER_TABLE,
  MAX_OBJECT_SIZE,
  MAX_SEAT_COUNT,
} from "@/lib/layout-json";
import { isChairType, isTableLikeType, type CanvasObject } from "@/types/layout";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { isUniformScaleResizeType } from "@/lib/canvas-resize";
import { NumberField } from "./NumberField";

function parseGuestNames(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim().slice(0, MAX_GUEST_NAME_LENGTH))
    .filter(Boolean)
    .slice(0, MAX_GUESTS_PER_TABLE);
}

/**
 * Keeps the raw text while typing. Showing the cleaned list back on every keystroke would
 * swallow the space in "Maria Santos" and the newline that starts the next guest.
 */
function GuestNamesField({
  guestNames,
  onChange,
}: {
  guestNames: string[];
  onChange: (names: string[]) => void;
}) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Guest names (one per line)</Label>
      <Textarea
        id={id}
        rows={8}
        value={text ?? guestNames.join("\n")}
        onChange={(e) => {
          setText(e.target.value);
          onChange(parseGuestNames(e.target.value));
        }}
        onBlur={() => setText(null)}
        placeholder={"Maria Santos\nJuan Dela Cruz"}
      />
    </div>
  );
}

function GuestAssignmentPanel({ obj }: { obj: CanvasObject }) {
  const id = useId();
  const updateObject = useLayoutEditorStore((s) => s.updateObject);

  if (isChairType(obj.type)) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-xs text-muted-foreground">
          Assign one guest to this chair. Table guest lists stay on each table&apos;s Guests tab.
        </p>
        <div className="space-y-2">
          <Label htmlFor={`${id}-guest`}>Guest name</Label>
          <Input
            id={`${id}-guest`}
            maxLength={MAX_GUEST_NAME_LENGTH}
            autoComplete="off"
            placeholder="e.g. Maria Santos"
            value={obj.meta.guestName ?? ""}
            onChange={(e) => {
              const raw = e.target.value;
              updateObject(obj.id, {
                meta: { guestName: raw.trim() === "" ? undefined : raw },
              });
            }}
          />
        </div>
      </div>
    );
  }

  if (!isTableLikeType(obj.type)) {
    return (
      <p className="text-sm text-muted-foreground">
        Guest lists apply to tables, buffets, bars, and similar furniture. Select a table or a chair
        on the canvas.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="space-y-2">
        <Label htmlFor={`${id}-seats`}>Seat count</Label>
        <NumberField
          id={`${id}-seats`}
          min={0}
          max={MAX_SEAT_COUNT}
          allowEmpty
          value={obj.meta.seatCount}
          onValueChange={(seatCount) => updateObject(obj.id, { meta: { seatCount } })}
        />
        <p className="text-xs text-muted-foreground">
          Set a positive number (1–24) to show dashed seat rings on the canvas. Drag chairs near a
          ring to snap them into free seats.
        </p>
      </div>
      <GuestNamesField
        guestNames={obj.meta.guestNames ?? []}
        onChange={(guestNames) => updateObject(obj.id, { meta: { guestNames } })}
      />
    </div>
  );
}

function ChairRingTableSection({ tableId }: { tableId: string }) {
  const obj = useLayoutEditorStore((s) => s.document.objects.find((o) => o.id === tableId));
  const updateObject = useLayoutEditorStore((s) => s.updateObject);
  const placeChairRingAroundTable = useLayoutEditorStore((s) => s.placeChairRingAroundTable);
  const [includeTableInGroup, setIncludeTableInGroup] = useState(false);

  if (!obj || !isTableLikeType(obj.type)) return null;

  const raw = obj.meta.seatCount;
  const ringCount = Math.min(24, Math.max(1, raw && raw > 0 ? raw : 8));

  return (
    <div className="space-y-3 rounded-lg border border-border/60 bg-muted/25 p-3">
      <p className="text-xs font-medium text-muted-foreground">Chair ring</p>
      <p className="text-xs text-muted-foreground">
        Evenly spaces chairs around this table. Run again to replace the previous ring for this
        table. Count is saved as seat count (1–24) and matches the Guests tab.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">Chairs</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 w-8 shrink-0 p-0"
          disabled={ringCount <= 1}
          onClick={() => updateObject(tableId, { meta: { seatCount: Math.max(1, ringCount - 1) } })}
          aria-label="Decrease chair count"
        >
          −
        </Button>
        <span className="min-w-[2ch] text-center text-sm tabular-nums">{ringCount}</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 w-8 shrink-0 p-0"
          disabled={ringCount >= 24}
          onClick={() =>
            updateObject(tableId, { meta: { seatCount: Math.min(24, ringCount + 1) } })
          }
          aria-label="Increase chair count"
        >
          +
        </Button>
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 rounded border-input accent-primary"
          checked={includeTableInGroup}
          onChange={(e) => setIncludeTableInGroup(e.target.checked)}
        />
        Move table with chairs (one group)
      </label>
      <Button
        type="button"
        className="w-full"
        onClick={() =>
          placeChairRingAroundTable(tableId, ringCount, {
            includeTableInGroup: includeTableInGroup,
          })
        }
      >
        Ring chairs
      </Button>
    </div>
  );
}

export function PropertiesPanel({ embedded = false }: { embedded?: boolean }) {
  const selectedIds = useLayoutEditorStore((s) => s.selectedIds);
  const id = useId();
  // Selecting derived values keeps the panel idle while other objects change.
  const obj = useLayoutEditorStore((s) => {
    const leadId = s.selectedIds.at(-1);
    return s.document.objects.find((o) => o.id === leadId);
  });
  const { anyGrouped, anyLocked, allLocked } = useLayoutEditorStore(
    useShallow((s) => {
      const selected = new Set(s.selectedIds);
      const metas = s.document.objects.filter((o) => selected.has(o.id)).map((o) => o.meta);
      return {
        anyGrouped: metas.some((m) => m.groupId),
        anyLocked: metas.some((m) => m.locked),
        allLocked: metas.length > 0 && metas.every((m) => m.locked),
      };
    }),
  );
  const updateObject = useLayoutEditorStore((s) => s.updateObject);
  const deleteSelection = useLayoutEditorStore((s) => s.deleteSelection);
  const duplicateSelection = useLayoutEditorStore((s) => s.duplicateSelection);
  const groupSelection = useLayoutEditorStore((s) => s.groupSelection);
  const ungroupSelection = useLayoutEditorStore((s) => s.ungroupSelection);
  const setSelectionLocked = useLayoutEditorStore((s) => s.setSelectionLocked);

  if (!obj) {
    return (
      <aside
        className={
          embedded
            ? "flex w-full flex-col gap-3 p-4"
            : "flex w-80 shrink-0 flex-col gap-3 rounded-xl border border-border/80 bg-card p-4 shadow-sm"
        }
      >
        <p className={cn("text-sm font-medium", !embedded && "pl-8")}>Properties</p>
        <p className="text-sm text-muted-foreground">
          Select an object on the canvas to edit its details, or drag a new item from the library.
        </p>
      </aside>
    );
  }

  return (
    <aside
      className={
        embedded
          ? "flex w-full flex-col gap-0 bg-transparent"
          : "flex w-80 shrink-0 flex-col gap-3 rounded-xl border border-border/80 bg-card p-0 shadow-sm"
      }
    >
      <div className={cn("border-b border-border/70 px-4 py-3", !embedded && "pl-12")}>
        <p className="text-sm font-semibold">Properties</p>
        <p className="text-xs capitalize text-muted-foreground">
          {obj.type.replaceAll("_", " ")}
          {selectedIds.length > 1 ? (
            <span className="block font-normal text-muted-foreground">
              {selectedIds.length} selected — editing the lead item; Delete / Duplicate apply to
              all.
            </span>
          ) : null}
        </p>
      </div>
      <Tabs defaultValue="props" className="flex flex-1 flex-col gap-0">
        <TabsList className="mx-4 mt-2 grid w-auto grid-cols-2">
          <TabsTrigger value="props">Layout</TabsTrigger>
          <TabsTrigger value="guests">Guests</TabsTrigger>
        </TabsList>
        <TabsContent value="props" className="mt-0 flex-1 outline-none">
          <ScrollArea className="h-[min(70vh,640px)]">
            {/* Keyed so half-typed numbers never carry over to the next selected object. */}
            <div key={obj.id} className="space-y-4 px-4 pb-4 pt-2">
              <div className="space-y-2">
                <Label htmlFor={`${id}-label`}>Label</Label>
                <Input
                  id={`${id}-label`}
                  maxLength={2000}
                  value={obj.label}
                  onChange={(e) => updateObject(obj.id, { label: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                {isUniformScaleResizeType(obj.type) ? (
                  <div className="col-span-2 space-y-2">
                    <Label htmlFor={`${id}-size`}>Size (width &amp; height)</Label>
                    <NumberField
                      id={`${id}-size`}
                      min={8}
                      max={MAX_OBJECT_SIZE}
                      value={Math.round(obj.width)}
                      onValueChange={(v = 8) => updateObject(obj.id, { width: v, height: v })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Kept square so round tables stay circular and chairs don&apos;t stretch.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor={`${id}-w`}>Width</Label>
                      <NumberField
                        id={`${id}-w`}
                        min={8}
                        max={MAX_OBJECT_SIZE}
                        value={Math.round(obj.width)}
                        onValueChange={(width = 8) => updateObject(obj.id, { width })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`${id}-h`}>Height</Label>
                      <NumberField
                        id={`${id}-h`}
                        min={8}
                        max={MAX_OBJECT_SIZE}
                        value={Math.round(obj.height)}
                        onValueChange={(height = 8) => updateObject(obj.id, { height })}
                      />
                    </div>
                  </>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${id}-rot`}>Rotation (deg)</Label>
                <NumberField
                  id={`${id}-rot`}
                  value={Math.round(obj.rotation)}
                  onValueChange={(rotation = 0) => updateObject(obj.id, { rotation })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${id}-color`}>Color</Label>
                <div className="flex gap-2">
                  <Input
                    id={`${id}-color`}
                    type="color"
                    className="h-10 w-14 cursor-pointer p-1"
                    value={obj.color.startsWith("#") ? obj.color : "#cccccc"}
                    onChange={(e) => updateObject(obj.id, { color: e.target.value })}
                  />
                  <Input
                    aria-label="Color hex value"
                    maxLength={100}
                    value={obj.color}
                    onChange={(e) => updateObject(obj.id, { color: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${id}-notes`}>Notes</Label>
                <Textarea
                  id={`${id}-notes`}
                  maxLength={20_000}
                  rows={3}
                  value={obj.meta.notes ?? ""}
                  onChange={(e) =>
                    updateObject(obj.id, { meta: { notes: e.target.value || undefined } })
                  }
                />
              </div>
              {isTableLikeType(obj.type) ? (
                <ChairRingTableSection key={obj.id} tableId={obj.id} />
              ) : null}
              <Separator />
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Groups &amp; lock</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={selectedIds.length < 2}
                    onClick={() => groupSelection()}
                  >
                    Group selection
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={!anyGrouped}
                    onClick={() => ungroupSelection()}
                  >
                    Ungroup
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={selectedIds.length === 0 || allLocked}
                    onClick={() => setSelectionLocked(true)}
                  >
                    Lock position
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!anyLocked}
                    onClick={() => setSelectionLocked(false)}
                  >
                    Unlock
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Grouped items move together. Locked items show a padlock on the canvas and
                  can&apos;t be dragged or resized — use Unlock, or drag another item in the same
                  group. Round and banquet tables show dashed seat rings; drag a lone chair near a
                  ring to snap into a free slot on release.
                </p>
              </div>
              <Separator />
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" onClick={() => duplicateSelection()}>
                  Duplicate{selectedIds.length > 1 ? ` (${selectedIds.length})` : ""}
                </Button>
                <Button type="button" variant="destructive" onClick={() => deleteSelection()}>
                  Delete{selectedIds.length > 1 ? ` (${selectedIds.length})` : ""}
                </Button>
              </div>
            </div>
          </ScrollArea>
        </TabsContent>
        <TabsContent value="guests" className="mt-0 flex-1 outline-none">
          <ScrollArea className="h-[min(70vh,640px)]">
            <div className="px-4 pb-4 pt-2">
              <GuestAssignmentPanel key={obj.id} obj={obj} />
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </aside>
  );
}
