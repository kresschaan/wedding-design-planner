"use client";

import { Suspense, useMemo } from "react";
import { ContactShadows, Environment, OrbitControls, Sky } from "@react-three/drei";
import { ballroomPreviewCamera } from "@/lib/layout-3d/ballroom-camera";
import {
  LAYOUT_SCENE_METERS_PER_PX,
  objectIsLargeFloorZone,
} from "@/lib/layout-3d/scene-from-layout";
import { getVenueTheme } from "@/lib/layout-3d/venue-theme";
import type { BallroomCameraPreset, BallroomNavMode } from "@/stores/layout-editor-store";
import { isTableLikeType, type CanvasObject, type VenueSetting } from "@/types/layout";
import { AutoTableChairs } from "./chairs";
import { ChandelierGroup } from "./Chandeliers";
import { LayoutObject3D } from "./LayoutObject3D";
import { CameraPreset, OrbitKeyboardMove, WalkControls } from "./navigation-controls";
import { Person } from "./Person";
import { SceneErrorBoundary } from "./SceneErrorBoundary";
import { BallroomRoom, GardenSurroundings } from "./VenueRoom";
import { VenueThemeContext } from "./venue-theme-context";

export function Ballroom3DScene({
  objects,
  canvasWidth,
  canvasHeight,
  venueSetting,
  selectedIds,
  cameraPreset,
  showWalls,
  showChandeliers,
  showFloorZones,
  navMode,
  showPerson,
  autoChairs,
}: {
  objects: CanvasObject[];
  canvasWidth: number;
  canvasHeight: number;
  venueSetting: VenueSetting;
  selectedIds: string[];
  cameraPreset: BallroomCameraPreset;
  showWalls: boolean;
  showChandeliers: boolean;
  showFloorZones: boolean;
  navMode: BallroomNavMode;
  showPerson: boolean;
  autoChairs: boolean;
}) {
  const sel = useMemo(() => new Set(selectedIds), [selectedIds]);
  const mpp = LAYOUT_SCENE_METERS_PER_PX;
  const fw = canvasWidth * mpp;
  const fd = canvasHeight * mpp;
  const halfDiag = Math.hypot(fw / 2, fd / 2);
  const roomSpan = Math.max(canvasWidth, canvasHeight) * mpp;
  const orbit = useMemo(
    () => ballroomPreviewCamera(canvasWidth, canvasHeight, cameraPreset, venueSetting),
    [canvasWidth, canvasHeight, cameraPreset, venueSetting],
  );

  const { floorZones, furniture } = useMemo(() => {
    const fz: CanvasObject[] = [];
    const fur: CanvasObject[] = [];
    for (const o of objects) {
      if (objectIsLargeFloorZone(o, canvasWidth, canvasHeight)) fz.push(o);
      else fur.push(o);
    }
    return { floorZones: fz, furniture: fur };
  }, [objects, canvasWidth, canvasHeight]);

  const ringTables = useMemo(
    () => new Map(objects.filter((o) => isTableLikeType(o.type)).map((o) => [o.id, o])),
    [objects],
  );

  const autoChairTables = useMemo(() => {
    if (!autoChairs) return [] as CanvasObject[];
    const ringed = new Set<string>();
    for (const o of objects) {
      if (o.type === "chair" && o.meta.chairRingForTableId) ringed.add(o.meta.chairRingForTableId);
    }
    return objects.filter(
      (o) =>
        isTableLikeType(o.type) &&
        o.type !== "sweetheart_table" &&
        (o.meta.seatCount ?? 0) > 0 &&
        !ringed.has(o.id),
    );
  }, [objects, autoChairs]);

  const personZ = fd * 0.34;
  const theme = useMemo(() => getVenueTheme(venueSetting), [venueSetting]);

  const outdoors = venueSetting === "outdoor_garden";
  return (
    <VenueThemeContext.Provider value={theme}>
      <color attach="background" args={[outdoors ? "#c2dbe8" : "#e8dfd6"]} />
      <fog
        attach="fog"
        args={[
          outdoors ? "#cfe1ea" : "#d4c9bf",
          Math.max(4, halfDiag * (outdoors ? 2.6 : 1.45)),
          Math.max(18, halfDiag * (outdoors ? 8 : 5.2)),
        ]}
      />

      <hemisphereLight intensity={0.62} color="#fff8ef" groundColor="#5c4d3f" />
      <directionalLight
        position={[roomSpan * 0.85, roomSpan * 0.95, roomSpan * 0.42]}
        intensity={0.95}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={roomSpan * 4}
        shadow-camera-left={-roomSpan * 1.2}
        shadow-camera-right={roomSpan * 1.2}
        shadow-camera-top={roomSpan * 1.2}
        shadow-camera-bottom={-roomSpan * 1.2}
        shadow-bias={-0.00025}
        color="#fff5e6"
      />

      {venueSetting === "outdoor_garden" ? (
        <>
          <Sky sunPosition={[50, 32, 40]} turbidity={6} mieCoefficient={0.005} />
          <GardenSurroundings fw={fw} fd={fd} />
        </>
      ) : null}

      {navMode === "orbit" ? <CameraPreset view={orbit} /> : null}

      <BallroomRoom
        canvasW={canvasWidth}
        canvasH={canvasHeight}
        venueSetting={venueSetting}
        showWalls={showWalls}
      />

      {showPerson && navMode === "orbit" ? <Person position={[0, 0, personZ]} /> : null}
      {showChandeliers && venueSetting !== "outdoor_garden" ? (
        <ChandelierGroup roomSpan={roomSpan} />
      ) : null}

      {showFloorZones
        ? floorZones.map((o) => (
            <LayoutObject3D
              key={o.id}
              o={o}
              canvasW={canvasWidth}
              canvasH={canvasHeight}
              selected={sel.has(o.id)}
              floorOverlay
              venueSetting={venueSetting}
            />
          ))
        : null}

      {furniture.length > 0 ? (
        <group name="layout-furniture">
          {furniture.map((o) => (
            <LayoutObject3D
              key={o.id}
              o={o}
              canvasW={canvasWidth}
              canvasH={canvasHeight}
              selected={sel.has(o.id)}
              ringTable={ringTables.get(o.meta.chairRingForTableId ?? "")}
              venueSetting={venueSetting}
            />
          ))}
        </group>
      ) : null}

      {autoChairTables.length > 0 ? (
        <group name="auto-table-chairs">
          {autoChairTables.map((t) => (
            <AutoTableChairs
              key={t.id}
              table={t}
              canvasW={canvasWidth}
              canvasH={canvasHeight}
              venueSetting={venueSetting}
            />
          ))}
        </group>
      ) : null}

      <ContactShadows
        position={[0, 0.001, 0]}
        opacity={0.38}
        scale={roomSpan * 1.8}
        blur={2.2}
        far={8}
      />

      {/* The reflections come from a CDN. Without them the room only looks flatter. */}
      <SceneErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          {venueSetting === "outdoor_garden" ? (
            <Environment preset="park" environmentIntensity={0.52} />
          ) : (
            <Environment preset="lobby" environmentIntensity={0.48} />
          )}
        </Suspense>
      </SceneErrorBoundary>

      {navMode === "walk" ? (
        <WalkControls startX={0} startZ={personZ} halfX={fw / 2} halfZ={fd / 2} />
      ) : (
        <>
          <OrbitControls
            makeDefault
            minPolarAngle={0.12}
            maxPolarAngle={Math.PI / 2 - 0.06}
            minDistance={orbit.minOrbitDist}
            maxDistance={orbit.maxOrbitDist}
            target={orbit.target}
            enablePan
            screenSpacePanning={false}
            rotateSpeed={0.4}
            panSpeed={0.7}
            enableDamping
            dampingFactor={0.08}
          />
          <OrbitKeyboardMove halfX={fw / 2} halfZ={fd / 2} />
        </>
      )}
    </VenueThemeContext.Provider>
  );
}
