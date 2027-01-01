import { useMemo } from "react";
import { computeChairRingPositions } from "@/lib/chair-ring-layout";
import { getModelAsset } from "@/lib/layout-3d/model-registry";
import { layoutObjectCenterXZ } from "@/lib/layout-3d/scene-from-layout";
import {
  chairFacingYawRad,
  chairLayoutSpanPxForVenue,
  chairWorldFootprintMetersForVenue,
} from "@/lib/layout-chair-span";
import { defaultObjectForType } from "@/lib/sample-layout";
import type { CanvasObject, VenueSetting } from "@/types/layout";
import { GltfLayoutObject } from "./GltfLayoutObject";
import { RoundedBox } from "./rounded-box";
import { SelectionRing } from "./selection-ring";
import { CHAIR_SEAT_Y, useVenueTheme } from "./venue-theme-context";

function Chair3D({
  wx,
  wz,
  fx,
  fz,
  rotY,
  color,
  selected,
}: {
  wx: number;
  wz: number;
  fx: number;
  fz: number;
  rotY: number;
  color: string;
  selected: boolean;
}) {
  const seatY = CHAIR_SEAT_Y;
  const legH = seatY - 0.04;
  const legInsetX = fx * 0.34;
  const legInsetZ = fz * 0.34;
  const legR = Math.min(0.016, Math.min(fx, fz) * 0.065);

  const emissive = selected ? "#6b4c1a" : "#000000";
  const emissiveIntensity = selected ? 0.26 : 0;
  const upholstery = {
    color,
    roughness: 0.52,
    metalness: 0.05,
    clearcoat: 0.32,
    clearcoatRoughness: 0.38,
    envMapIntensity: 1.05,
    emissive,
    emissiveIntensity,
  } as const;

  const legPositions: [number, number, number][] = [
    [-legInsetX, legH / 2, -legInsetZ],
    [legInsetX, legH / 2, -legInsetZ],
    [-legInsetX, legH / 2, legInsetZ],
    [legInsetX, legH / 2, legInsetZ],
  ];

  return (
    <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
      {legPositions.map((p, i) => (
        <mesh key={i} position={p} castShadow receiveShadow>
          <cylinderGeometry args={[legR, legR * 0.82, legH, 12]} />
          <meshPhysicalMaterial
            color="#3f332c"
            roughness={0.58}
            metalness={0.14}
            clearcoat={0.12}
            clearcoatRoughness={0.45}
            envMapIntensity={0.45}
          />
        </mesh>
      ))}
      <mesh position={[0, seatY, 0]} castShadow receiveShadow>
        <RoundedBox
          args={[fx * 0.9, 0.055, fz * 0.88, 2, Math.min(0.024, Math.min(fx, fz) * 0.07)]}
        />
        <meshPhysicalMaterial {...upholstery} />
      </mesh>
      <mesh position={[0, seatY + 0.2, -fz * 0.3]} castShadow receiveShadow>
        <RoundedBox args={[fx * 0.92, 0.38, 0.065, 2, Math.min(0.02, fx * 0.055)]} />
        <meshPhysicalMaterial {...upholstery} />
      </mesh>
    </group>
  );
}

/** Rustic cross-back wooden chair (garden style): timber frame + X back. */
function CrossbackChair({
  wx,
  wz,
  fx,
  fz,
  rotY,
  selected,
  wood,
  seat,
}: {
  wx: number;
  wz: number;
  fx: number;
  fz: number;
  rotY: number;
  selected: boolean;
  wood: string;
  seat: string;
}) {
  const seatY = CHAIR_SEAT_Y;
  const halfX = fx * 0.4;
  const halfZ = fz * 0.4;
  const legR = Math.min(0.02, Math.min(fx, fz) * 0.05);
  const backTop = seatY + 0.48;
  const braceLo = seatY + 0.04;
  const braceHi = backTop - 0.05;
  const braceLen = Math.hypot(2 * halfX, braceHi - braceLo);
  const braceAng = Math.atan2(braceHi - braceLo, 2 * halfX);
  const braceY = (braceLo + braceHi) / 2;

  const woodMat = (
    <meshPhysicalMaterial
      color={wood}
      roughness={0.6}
      metalness={0.05}
      clearcoat={0.16}
      clearcoatRoughness={0.5}
      envMapIntensity={0.6}
      emissive={selected ? "#6b4c1a" : "#000000"}
      emissiveIntensity={selected ? 0.22 : 0}
    />
  );

  const frontLegs: [number, number, number][] = [
    [-halfX, seatY / 2, halfZ],
    [halfX, seatY / 2, halfZ],
  ];

  return (
    <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
      {/* front legs */}
      {frontLegs.map((p, i) => (
        <mesh key={`fl-${i}`} position={p} castShadow receiveShadow>
          <cylinderGeometry args={[legR, legR * 0.85, seatY, 10]} />
          {woodMat}
        </mesh>
      ))}
      {/* rear legs that continue up into the back posts */}
      {[-halfX, halfX].map((x, i) => (
        <mesh key={`rp-${i}`} position={[x, backTop / 2, -halfZ]} castShadow receiveShadow>
          <cylinderGeometry args={[legR, legR * 0.85, backTop, 10]} />
          {woodMat}
        </mesh>
      ))}
      {/* seat plank + cushion */}
      <mesh position={[0, seatY, 0]} castShadow receiveShadow>
        <boxGeometry args={[fx * 0.86, 0.05, fz * 0.82]} />
        {woodMat}
      </mesh>
      <mesh position={[0, seatY + 0.035, 0]} castShadow receiveShadow>
        <boxGeometry args={[fx * 0.78, 0.03, fz * 0.74]} />
        <meshPhysicalMaterial
          color={seat}
          roughness={0.7}
          metalness={0.02}
          sheen={0.4}
          envMapIntensity={0.5}
        />
      </mesh>
      {/* X cross brace on the back */}
      <mesh position={[0, braceY, -halfZ]} rotation={[0, 0, braceAng]} castShadow>
        <boxGeometry args={[braceLen, 0.035, 0.035]} />
        {woodMat}
      </mesh>
      <mesh position={[0, braceY, -halfZ]} rotation={[0, 0, -braceAng]} castShadow>
        <boxGeometry args={[braceLen, 0.035, 0.035]} />
        {woodMat}
      </mesh>
      {/* top rail */}
      <mesh position={[0, backTop - 0.02, -halfZ]} castShadow receiveShadow>
        <boxGeometry args={[2 * halfX + 0.06, 0.055, 0.05]} />
        {woodMat}
      </mesh>
      {selected ? <SelectionRing radius={Math.max(fx, fz) * 0.6} /> : null}
    </group>
  );
}

/**
 * Renders a chair in the active venue style: an upholstered GLB banquet chair
 * (ballroom / church) or a rustic cross-back wooden chair (garden).
 */
export function ThemedChair({
  wx,
  wz,
  fx,
  fz,
  rotY,
  selected = false,
}: {
  wx: number;
  wz: number;
  fx: number;
  fz: number;
  rotY: number;
  selected?: boolean;
}) {
  const theme = useVenueTheme();
  if (theme.chairStyle === "crossback") {
    return (
      <CrossbackChair
        wx={wx}
        wz={wz}
        fx={fx}
        fz={fz}
        // Match the GLB chair's baked-in yaw offset (its loader adds π) so garden
        // chairs share the same facing convention at every call site.
        rotY={rotY + Math.PI}
        selected={selected}
        wood={theme.chairWoodHex}
        seat={theme.chairSeatHex}
      />
    );
  }
  const asset = getModelAsset("chair");
  const fallback = (
    <Chair3D
      wx={wx}
      wz={wz}
      fx={fx}
      fz={fz}
      rotY={rotY}
      color={theme.chairUpholsteryHex}
      selected={selected}
    />
  );
  return asset ? (
    <GltfLayoutObject
      asset={asset}
      wx={wx}
      wz={wz}
      fx={fx}
      fz={fz}
      rotY={rotY}
      selected={selected}
      fallback={fallback}
    />
  ) : (
    fallback
  );
}

/** Visual-only chairs ringed around a table that has a seat count but no placed chairs. */
export function AutoTableChairs({
  table,
  canvasW,
  canvasH,
  venueSetting,
}: {
  table: CanvasObject;
  canvasW: number;
  canvasH: number;
  venueSetting: VenueSetting;
}) {
  const seat = table.meta.seatCount ?? 0;
  const chairBase = useMemo(() => defaultObjectForType("chair"), []);
  const { fx, fz } = chairWorldFootprintMetersForVenue(venueSetting);
  const chairPx = chairLayoutSpanPxForVenue(venueSetting);

  const chairs = useMemo(() => {
    if (seat <= 0) return [];
    const positions = computeChairRingPositions(table, Math.min(24, seat), chairPx, chairPx);
    return positions.map((p, i) => {
      const chairObj = {
        ...chairBase,
        id: "",
        x: p.x,
        y: p.y,
        width: chairPx,
        height: chairPx,
      } as CanvasObject;
      const [cx, cz] = layoutObjectCenterXZ(chairObj, canvasW, canvasH);
      const yaw = chairFacingYawRad(chairObj, table, canvasW, canvasH);
      return { id: `${table.id}-ac-${i}`, cx, cz, yaw };
    });
  }, [seat, table, chairBase, chairPx, canvasW, canvasH]);

  return (
    <>
      {chairs.map((c) => (
        <ThemedChair key={c.id} wx={c.cx} wz={c.cz} fx={fx} fz={fz} rotY={c.yaw} />
      ))}
    </>
  );
}
