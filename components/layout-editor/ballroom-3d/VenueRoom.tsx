import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  createPlasterTexture,
  createWoodPlankTexture,
} from "@/lib/layout-3d/procedural-room-textures";
import { LAYOUT_SCENE_METERS_PER_PX } from "@/lib/layout-3d/scene-from-layout";
import type { VenueSetting } from "@/types/layout";
import { RoundedBox } from "./rounded-box";

const GLASS = ["#6f9fd0", "#d08fae", "#d6b24f", "#76b08a", "#a87fb0", "#cf7f6a"];

/** Tall arched stained-glass windows along the two side walls (cathedral). */
function ChurchWindows({ fw, fd, wallH }: { fw: number; fd: number; wallH: number }) {
  const count = Math.max(3, Math.floor(fd / 3.4));
  const winW = 0.72;
  const winH = wallH * 0.46;
  const sillY = wallH * 0.52;

  const cols = useMemo(() => {
    const arr: { z: number; c: string }[] = [];
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      arr.push({ z: -fd / 2 + t * fd, c: GLASS[i % GLASS.length] });
    }
    return arr;
  }, [count, fd]);

  const sides = [-fw / 2 + 0.02, fw / 2 - 0.02];

  return (
    <group>
      {sides.map((x, si) =>
        cols.map((p, i) => (
          <group key={`${si}-${i}`} position={[x, sillY, p.z]} rotation={[0, Math.PI / 2, 0]}>
            <mesh>
              <planeGeometry args={[winW, winH]} />
              <meshStandardMaterial
                color={p.c}
                emissive={p.c}
                emissiveIntensity={0.6}
                side={THREE.DoubleSide}
                roughness={0.35}
                transparent
                opacity={0.92}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, winH / 2, 0]}>
              <circleGeometry args={[winW / 2, 18, 0, Math.PI]} />
              <meshStandardMaterial
                color={p.c}
                emissive={p.c}
                emissiveIntensity={0.6}
                side={THREE.DoubleSide}
                transparent
                opacity={0.92}
                toneMapped={false}
              />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
}

export function BallroomRoom({
  canvasW,
  canvasH,
  venueSetting,
  showWalls,
}: {
  canvasW: number;
  canvasH: number;
  venueSetting: VenueSetting;
  showWalls: boolean;
}) {
  const mpp = LAYOUT_SCENE_METERS_PER_PX;
  const fw = canvasW * mpp;
  const fd = canvasH * mpp;
  const wallH = venueSetting === "outdoor_garden" ? 2.2 : venueSetting === "church" ? 4.4 : 2.95;
  const wallT = 0.12;
  const { wallHex, floorHex, woodWalls } = useMemo(() => {
    if (venueSetting === "church") {
      // Warm cream plaster + pale stone floor for a cathedral nave.
      return { wallHex: "#e9e1d2", floorHex: "#cabfa8", woodWalls: false };
    }
    if (venueSetting === "outdoor_garden") {
      return { wallHex: "#dfe8df", floorHex: "#b8c9a8", woodWalls: false };
    }
    // Warm honey wood-slat walls (resort ballroom look).
    return { wallHex: "#a06f3e", floorHex: "#caa978", woodWalls: true };
  }, [venueSetting]);

  const floorTex = useMemo(() => {
    const texture = createWoodPlankTexture(floorHex);
    texture.repeat.set(Math.max(6, Math.round(fw / 0.32)), Math.max(6, Math.round(fd / 0.32)));
    return texture;
  }, [floorHex, fw, fd]);
  const wallTex = useMemo(() => {
    const texture = woodWalls ? createWoodPlankTexture(wallHex) : createPlasterTexture(wallHex);
    // Wood: stretch planks across the width, ~10 slats per tile, so the wall reads as fine
    // warm timber boards.
    const [tileW, tileH] = woodWalls ? [5, 1.5] : [1.4, 1.1];
    texture.repeat.set(Math.max(2, Math.round(fw / tileW)), Math.max(2, Math.round(wallH / tileH)));
    return texture;
  }, [woodWalls, wallHex, fw, wallH]);

  useEffect(() => () => floorTex.dispose(), [floorTex]);
  useEffect(() => () => wallTex.dispose(), [wallTex]);

  const wallRadius = Math.min(0.045, wallT / 2 - 0.001);

  const wallMatProps = woodWalls
    ? {
        map: wallTex,
        color: "#f4e3cf" as const,
        roughness: 0.68,
        metalness: 0.04,
        clearcoat: 0.12,
        clearcoatRoughness: 0.45,
        envMapIntensity: 0.7,
      }
    : {
        map: wallTex,
        color: "#ffffff" as const,
        roughness: 0.82,
        metalness: 0.02,
        clearcoat: 0.06,
        clearcoatRoughness: 0.55,
        envMapIntensity: 0.55,
      };

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, 0]}>
        <planeGeometry args={[fw + wallT * 2, fd + wallT * 2]} />
        <meshPhysicalMaterial
          map={floorTex}
          color="#ffffff"
          roughness={0.58}
          metalness={0.04}
          clearcoat={0.08}
          clearcoatRoughness={0.42}
          envMapIntensity={0.65}
        />
      </mesh>
      {showWalls && venueSetting !== "outdoor_garden" ? (
        <>
          <mesh position={[0, wallH / 2, -fd / 2 - wallT / 2]} receiveShadow castShadow>
            <RoundedBox args={[fw + wallT * 2, wallH, wallT, 2, wallRadius]} />
            <meshPhysicalMaterial {...wallMatProps} />
          </mesh>
          <mesh position={[-fw / 2 - wallT / 2, wallH / 2, 0]} receiveShadow castShadow>
            <RoundedBox args={[wallT, wallH, fd, 2, wallRadius]} />
            <meshPhysicalMaterial {...wallMatProps} />
          </mesh>
          <mesh position={[fw / 2 + wallT / 2, wallH / 2, 0]} receiveShadow castShadow>
            <RoundedBox args={[wallT, wallH, fd, 2, wallRadius]} />
            <meshPhysicalMaterial {...wallMatProps} />
          </mesh>
          {venueSetting === "church" ? <ChurchWindows fw={fw} fd={fd} wallH={wallH} /> : null}
        </>
      ) : null}
    </group>
  );
}

/** A stylized low-poly tree: tapered trunk + a few flat-shaded foliage blobs. */
function Tree({ x, z, h, seed }: { x: number; z: number; h: number; seed: number }) {
  const trunkH = h * 0.42;
  const foliR = h * 0.34;
  const leaves = ["#5f8a4e", "#6f9b5a", "#79a866", "#54804a"];
  const blobs = [
    { dx: 0, dy: trunkH + foliR * 0.7, r: foliR },
    { dx: foliR * 0.5, dy: trunkH + foliR * 1.1, r: foliR * 0.72 },
    { dx: -foliR * 0.55, dy: trunkH + foliR * 1.0, r: foliR * 0.66 },
    { dx: 0, dy: trunkH + foliR * 1.55, r: foliR * 0.78 },
  ];
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, trunkH / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[h * 0.045, h * 0.07, trunkH, 10]} />
        <meshStandardMaterial color="#6b4f33" roughness={0.9} metalness={0.02} />
      </mesh>
      {blobs.map((b, i) => (
        <mesh key={i} position={[b.dx, b.dy, b.dx * 0.3]} castShadow>
          <icosahedronGeometry args={[b.r, 1]} />
          <meshStandardMaterial
            color={leaves[(seed + i) % leaves.length]}
            roughness={0.82}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Outdoor garden surroundings: a wide grass lawn, a clipped hedge border, and a
 * ring of trees framing the scene in place of interior walls.
 */
export function GardenSurroundings({ fw, fd }: { fw: number; fd: number }) {
  const margin = 1.7;
  const hx = fw / 2 + margin;
  const hz = fd / 2 + margin;

  const trees = useMemo(() => {
    const out: { x: number; z: number; h: number; seed: number }[] = [];
    const nX = Math.max(3, Math.round(fw / 3.2));
    const nZ = Math.max(3, Math.round(fd / 3.2));
    let s = 0;
    const jitter = (i: number) => (((i * 73 + 17) % 11) / 11 - 0.5) * 1.1;
    const ht = (i: number) => 3 + (((i * 53 + 29) % 7) / 7) * 1.8;
    for (let i = 0; i <= nX; i++) {
      const x = -fw / 2 + (i / nX) * fw + jitter(i);
      out.push({ x, z: -hz - Math.abs(jitter(i)) * 0.6, h: ht(s), seed: s++ });
      out.push({ x, z: hz + Math.abs(jitter(i + 3)) * 0.6, h: ht(s), seed: s++ });
    }
    for (let i = 1; i < nZ; i++) {
      const z = -fd / 2 + (i / nZ) * fd + jitter(i);
      out.push({ x: -hx - Math.abs(jitter(i + 1)) * 0.6, z, h: ht(s), seed: s++ });
      out.push({ x: hx + Math.abs(jitter(i + 5)) * 0.6, z, h: ht(s), seed: s++ });
    }
    return out;
  }, [fw, fd, hx, hz]);

  const hedgeH = 0.55;
  const hedgeT = 0.35;
  const hedgeMat = (
    <meshStandardMaterial color="#4f7a44" roughness={0.85} metalness={0.02} flatShading />
  );

  return (
    <group>
      {/* wide grass lawn extending well beyond the working floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]} receiveShadow>
        <planeGeometry args={[fw + 26, fd + 26]} />
        <meshStandardMaterial color="#86a35f" roughness={0.95} metalness={0} />
      </mesh>

      {/* clipped hedge border just inside the tree ring */}
      <mesh position={[0, hedgeH / 2, -hz + 0.4]} castShadow receiveShadow>
        <boxGeometry args={[fw + margin * 2, hedgeH, hedgeT]} />
        {hedgeMat}
      </mesh>
      <mesh position={[0, hedgeH / 2, hz - 0.4]} castShadow receiveShadow>
        <boxGeometry args={[fw + margin * 2, hedgeH, hedgeT]} />
        {hedgeMat}
      </mesh>
      <mesh position={[-hx + 0.4, hedgeH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[hedgeT, hedgeH, fd + margin * 2]} />
        {hedgeMat}
      </mesh>
      <mesh position={[hx - 0.4, hedgeH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[hedgeT, hedgeH, fd + margin * 2]} />
        {hedgeMat}
      </mesh>

      {trees.map((t, i) => (
        <Tree key={i} x={t.x} z={t.z} h={t.h} seed={t.seed} />
      ))}
    </group>
  );
}
