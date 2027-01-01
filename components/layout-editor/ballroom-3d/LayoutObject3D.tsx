import { memo, type ReactNode } from "react";
import { getModelAsset } from "@/lib/layout-3d/model-registry";
import {
  layoutObjectCenterXZ,
  meshHeightForType,
  meshMetalRough,
  objectFloorFootprint,
  parseLayoutColor,
} from "@/lib/layout-3d/scene-from-layout";
import {
  chairFacingYawRad,
  chairLayoutSpanPxForVenue,
  chairWorldFootprintMetersForVenue,
} from "@/lib/layout-chair-span";
import type { CanvasObject, VenueSetting } from "@/types/layout";
import { ThemedChair } from "./chairs";
import {
  CeremonyArch,
  Stage,
  SpeakerStand,
  ProjectorScreen,
  Doorway,
  PhotoBooth,
  ChurchPew,
  Altar,
  TentCanopy,
} from "./fixtures";
import { FloralArrangement } from "./FloralArrangement";
import { GltfLayoutObject } from "./GltfLayoutObject";
import { RoundedBox } from "./rounded-box";
import { SelectionRing } from "./selection-ring";
import { LeggedBanquetTable, RoundTable, SweetheartTable } from "./tables";
import { useVenueTheme } from "./venue-theme-context";

const ROUND_TABLE_TYPES = new Set<CanvasObject["type"]>([
  "round_table",
  "gift_table",
  "dessert_table",
]);
const RECT_TABLE_TYPES = new Set<CanvasObject["type"]>(["rectangular_table", "buffet_table"]);

/** Memoised so editing one object does not rebuild every mesh in the room. */
export const LayoutObject3D = memo(function LayoutObject3D({
  o,
  canvasW,
  canvasH,
  selected,
  floorOverlay = false,
  ringTable,
  venueSetting,
}: {
  o: CanvasObject;
  canvasW: number;
  canvasH: number;
  selected: boolean;
  /** Large reserved / dance / aisle zones — thin decal so tables & chairs stay visible. */
  floorOverlay?: boolean;
  /** The table a ring chair belongs to, so the chair can face it. */
  ringTable?: CanvasObject;
  venueSetting: VenueSetting;
}) {
  const theme = useVenueTheme();
  const [wx, wz] = layoutObjectCenterXZ(o, canvasW, canvasH);
  const { fx, fz } = objectFloorFootprint(o);
  const h = meshHeightForType(o.type);
  const rotY = (o.rotation * Math.PI) / 180;
  const color = parseLayoutColor(o.color);
  const { metalness, roughness } = meshMetalRough(o.type);
  const emissive = selected ? "#6b4c1a" : "#000000";
  const emissiveIntensity = selected ? 0.22 : 0;

  const boxRadius = Math.min(0.045, Math.max(0.012, Math.min(fx, h, fz) * 0.095));
  const box = <RoundedBox args={[fx, h, fz, 2, boxRadius]} />;

  if (floorOverlay) {
    const decalH = 0.014;
    return (
      <mesh position={[wx, decalH / 2 + 0.002, wz]} rotation={[0, rotY, 0]} receiveShadow>
        <RoundedBox args={[fx, decalH, fz, 1, Math.min(0.008, decalH * 0.45)]} />
        <meshPhysicalMaterial
          color={color}
          transparent
          opacity={0.34}
          depthWrite={false}
          roughness={0.78}
          metalness={0.04}
          clearcoat={0.04}
          envMapIntensity={0.35}
        />
      </mesh>
    );
  }

  if (o.type === "text_label") {
    return (
      <mesh position={[wx, h / 2 + 0.01, wz]} rotation={[0, rotY, 0]} receiveShadow>
        {box}
        <meshPhysicalMaterial
          color={color}
          roughness={0.88}
          metalness={0.02}
          transparent
          opacity={0.88}
          clearcoat={0.06}
          envMapIntensity={0.45}
        />
      </mesh>
    );
  }

  if (o.type === "sweetheart_table") {
    return (
      <SweetheartTable
        wx={wx}
        wz={wz}
        fx={fx}
        fz={fz}
        rotY={rotY}
        accent={color}
        selected={selected}
      />
    );
  }

  if (ROUND_TABLE_TYPES.has(o.type)) {
    return (
      <RoundTable
        wx={wx}
        wz={wz}
        fx={fx}
        fz={fz}
        rotY={rotY}
        accent={color}
        withCenterpiece={o.type === "round_table"}
        selected={selected}
      />
    );
  }

  if (RECT_TABLE_TYPES.has(o.type)) {
    // Rectangular / buffet tables use the low legged design so they read as
    // tables, not counters. Buffet tables stay clear of florals (food service).
    return (
      <LeggedBanquetTable
        wx={wx}
        wz={wz}
        fx={fx}
        fz={fz}
        rotY={rotY}
        accent={color}
        selected={selected}
        withCenterpiece={o.type === "rectangular_table"}
      />
    );
  }

  if (o.type === "ceremony_arch" || o.type === "garden_arbor") {
    return (
      <CeremonyArch
        wx={wx}
        wz={wz}
        fx={fx}
        h={h}
        rotY={rotY}
        accent={color}
        greenery={o.type === "garden_arbor"}
        selected={selected}
      />
    );
  }

  if (o.type === "stage") {
    return <Stage wx={wx} wz={wz} fx={fx} fz={fz} rotY={rotY} accent={color} selected={selected} />;
  }

  if (o.type === "speaker") {
    return <SpeakerStand wx={wx} wz={wz} fx={fx} fz={fz} h={h} rotY={rotY} selected={selected} />;
  }

  if (o.type === "projector_screen") {
    return <ProjectorScreen wx={wx} wz={wz} fx={fx} h={h} rotY={rotY} selected={selected} />;
  }

  if (o.type === "entrance" || o.type === "exit") {
    return <Doorway wx={wx} wz={wz} fx={fx} h={h} rotY={rotY} accent={color} selected={selected} />;
  }

  if (o.type === "photo_booth") {
    return (
      <PhotoBooth wx={wx} wz={wz} fx={fx} fz={fz} rotY={rotY} accent={color} selected={selected} />
    );
  }

  if (o.type === "plant_decor" || o.type === "flower_stand") {
    const s = o.type === "plant_decor" ? 1 : 0.82;
    return (
      <group position={[wx, 0, wz]} rotation={[0, rotY, 0]} scale={s}>
        <FloralArrangement variant="stand" accent={color} />
        {selected ? <SelectionRing radius={0.32} /> : null}
      </group>
    );
  }

  // Reserved / VIP area (when small enough to be furniture, not a floor zone):
  // present it as a low legged banquet table (matching the head table) rather
  // than a tall draped block / counter.
  if (o.type === "reserved_area") {
    return (
      <LeggedBanquetTable
        wx={wx}
        wz={wz}
        fx={fx}
        fz={fz}
        rotY={rotY}
        accent={color}
        selected={selected}
      />
    );
  }

  if (o.type === "chair") {
    const spanPx = chairLayoutSpanPxForVenue(venueSetting);
    const layoutChair =
      o.meta.chairRingForTableId != null
        ? { ...o, width: Math.max(o.width, spanPx), height: Math.max(o.height, spanPx) }
        : o;
    const [cwx, cwz] =
      layoutChair === o ? [wx, wz] : layoutObjectCenterXZ(layoutChair, canvasW, canvasH);
    const { fx: cfx, fz: cfz } = chairWorldFootprintMetersForVenue(venueSetting);
    const chairRotY = ringTable
      ? chairFacingYawRad(layoutChair, ringTable, canvasW, canvasH)
      : rotY;
    return <ThemedChair wx={cwx} wz={cwz} fx={cfx} fz={cfz} rotY={chairRotY} selected={selected} />;
  }

  if (o.type === "church_pew") {
    return (
      <ChurchPew
        wx={wx}
        wz={wz}
        fx={fx}
        fz={fz}
        rotY={rotY}
        wood={theme.woodHex}
        selected={selected}
      />
    );
  }

  if (o.type === "altar") {
    return <Altar wx={wx} wz={wz} fx={fx} fz={fz} rotY={rotY} accent={color} selected={selected} />;
  }

  if (o.type === "outdoor_tent") {
    return <TentCanopy wx={wx} wz={wz} fx={fx} fz={fz} rotY={rotY} selected={selected} />;
  }

  let primitive: ReactNode;
  if (o.type === "aisle") {
    primitive = (
      <mesh position={[wx, h / 2, wz]} rotation={[0, rotY, 0]} receiveShadow>
        {box}
        <meshPhysicalMaterial
          color="#a8a29e"
          roughness={0.88}
          metalness={0.02}
          transparent
          opacity={0.45}
          depthWrite={false}
          envMapIntensity={0.35}
        />
      </mesh>
    );
  } else {
    primitive = (
      <mesh position={[wx, h / 2, wz]} rotation={[0, rotY, 0]} castShadow receiveShadow>
        {box}
        <meshPhysicalMaterial
          color={color}
          roughness={roughness * 0.9}
          metalness={metalness}
          clearcoat={0.18}
          clearcoatRoughness={0.48}
          envMapIntensity={0.88}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
    );
  }

  const modelAsset = getModelAsset(o.type);
  if (modelAsset) {
    return (
      <GltfLayoutObject
        asset={modelAsset}
        wx={wx}
        wz={wz}
        fx={fx}
        fz={fz}
        rotY={rotY}
        selected={selected}
        fallback={primitive}
      />
    );
  }

  return primitive;
});
