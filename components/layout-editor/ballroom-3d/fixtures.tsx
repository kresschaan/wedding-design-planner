import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBox } from "./rounded-box";
import { SelectionRing } from "./selection-ring";
import { FloralArrangement } from "./FloralArrangement";
import { useVenueTheme } from "./venue-theme-context";

/** Ceremony arch / garden arbor — posts, arched top, floral accents. */
export function CeremonyArch({
  wx,
  wz,
  fx,
  h,
  rotY,
  accent,
  greenery,
  selected,
}: {
  wx: number;
  wz: number;
  fx: number;
  h: number;
  rotY: number;
  accent: string;
  greenery: boolean;
  selected: boolean;
}) {
  const span = fx * 0.42;
  const postH = h * 0.8;
  const frameHex = greenery ? "#8a6f4f" : "#efe9dd";
  const leaf = "#6f8f5e";
  const florals: [number, number, number, string][] = [
    [-span, postH, 0, accent],
    [span, postH, 0, accent],
    [-span * 0.5, postH + span * 0.7, 0, greenery ? leaf : "#f3d9e2"],
    [span * 0.5, postH + span * 0.7, 0, greenery ? leaf : "#f3d9e2"],
    [0, postH + span, 0, accent],
  ];
  return (
    <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
      {[-span, span].map((x, i) => (
        <mesh key={i} position={[x, postH / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.055, 0.06, postH, 18]} />
          <meshPhysicalMaterial
            color={frameHex}
            roughness={0.6}
            metalness={0.05}
            envMapIntensity={0.6}
          />
        </mesh>
      ))}
      <mesh position={[0, postH, 0]} castShadow>
        <torusGeometry args={[span, 0.055, 16, 40, Math.PI]} />
        <meshPhysicalMaterial
          color={frameHex}
          roughness={0.6}
          metalness={0.05}
          envMapIntensity={0.6}
        />
      </mesh>
      {florals.map((f, i) => (
        <mesh key={`f${i}`} position={[f[0], f[1], f[2]]} castShadow>
          <icosahedronGeometry args={[0.13, 1]} />
          <meshPhysicalMaterial
            color={f[3]}
            roughness={0.65}
            metalness={0.03}
            sheen={0.4}
            envMapIntensity={0.6}
          />
        </mesh>
      ))}
      {selected ? <SelectionRing radius={span * 1.2} /> : null}
    </group>
  );
}

/** Low carpeted stage / riser with skirt, gold trim and front steps. */
export function Stage({
  wx,
  wz,
  fx,
  fz,
  rotY,
  accent,
  selected,
}: {
  wx: number;
  wz: number;
  fx: number;
  fz: number;
  rotY: number;
  accent: string;
  selected: boolean;
}) {
  // Keep risers low so they read as a platform, not a tall block.
  const th = Math.min(0.34, Math.max(0.16, Math.min(fx, fz) * 0.18));
  const carpet = "#6e1f2a";
  return (
    <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
      {/* riser body (skirt) */}
      <mesh position={[0, th / 2, 0]} castShadow receiveShadow>
        <RoundedBox args={[fx, th, fz, 2, 0.04]} />
        <meshPhysicalMaterial
          color="#3b332e"
          roughness={0.62}
          metalness={0.06}
          envMapIntensity={0.55}
        />
      </mesh>
      {/* carpet covering the deck */}
      <mesh position={[0, th + 0.01, 0]} receiveShadow>
        <boxGeometry args={[fx * 0.96, 0.02, fz * 0.96]} />
        <meshPhysicalMaterial
          color={carpet}
          roughness={0.86}
          metalness={0.02}
          sheen={0.3}
          envMapIntensity={0.4}
        />
      </mesh>
      {/* gold trim along the top edge */}
      <mesh position={[0, th + 0.002, 0]}>
        <boxGeometry args={[fx, 0.02, fz]} />
        <meshPhysicalMaterial
          color={accent}
          roughness={0.4}
          metalness={0.5}
          envMapIntensity={1.1}
        />
      </mesh>
      {/* two front steps */}
      <mesh position={[0, th * 0.34, fz / 2 + 0.07]} castShadow receiveShadow>
        <boxGeometry args={[fx * 0.46, th * 0.68, 0.14]} />
        <meshPhysicalMaterial
          color="#3b332e"
          roughness={0.62}
          metalness={0.06}
          envMapIntensity={0.55}
        />
      </mesh>
      <mesh position={[0, th * 0.5, fz / 2 + 0.07]} receiveShadow>
        <boxGeometry args={[fx * 0.46, 0.016, 0.14]} />
        <meshPhysicalMaterial
          color={carpet}
          roughness={0.86}
          metalness={0.02}
          envMapIntensity={0.4}
        />
      </mesh>
      {selected ? <SelectionRing radius={Math.max(fx, fz) / 2} /> : null}
    </group>
  );
}

/** PA speaker on a tripod stand with woofer + tweeter cones. */
export function SpeakerStand({
  wx,
  wz,
  fx,
  fz,
  h,
  rotY,
  selected,
}: {
  wx: number;
  wz: number;
  fx: number;
  fz: number;
  h: number;
  rotY: number;
  selected: boolean;
}) {
  const cabW = Math.max(0.3, Math.min(fx, fz) * 1.1);
  const cabD = cabW * 0.8;
  const cabH = Math.min(0.66, Math.max(0.42, cabW * 1.7));
  const standH = Math.max(0.55, h - cabH);
  const cabHex = "#2c2c30";
  return (
    <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
      {/* base */}
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[cabW * 0.42, cabW * 0.46, 0.04, 24]} />
        <meshPhysicalMaterial
          color="#1f1f22"
          roughness={0.6}
          metalness={0.3}
          envMapIntensity={0.6}
        />
      </mesh>
      {/* pole */}
      <mesh position={[0, standH / 2, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.026, standH, 16]} />
        <meshPhysicalMaterial
          color="#3a3a3e"
          roughness={0.45}
          metalness={0.6}
          envMapIntensity={0.8}
        />
      </mesh>
      {/* cabinet */}
      <mesh position={[0, standH + cabH / 2, 0]} castShadow receiveShadow>
        <RoundedBox args={[cabW, cabH, cabD, 2, 0.03]} />
        <meshPhysicalMaterial
          color={cabHex}
          roughness={0.55}
          metalness={0.18}
          clearcoat={0.12}
          envMapIntensity={0.7}
        />
      </mesh>
      {/* woofer + tweeter on the front (+Z) face */}
      <mesh position={[0, standH + cabH * 0.38, cabD / 2 + 0.001]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[cabW * 0.3, cabW * 0.3, 0.02, 24]} />
        <meshPhysicalMaterial
          color="#141416"
          roughness={0.7}
          metalness={0.2}
          envMapIntensity={0.5}
        />
      </mesh>
      <mesh position={[0, standH + cabH * 0.72, cabD / 2 + 0.001]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[cabW * 0.12, cabW * 0.12, 0.02, 20]} />
        <meshPhysicalMaterial
          color="#141416"
          roughness={0.6}
          metalness={0.3}
          envMapIntensity={0.6}
        />
      </mesh>
      {selected ? <SelectionRing radius={cabW * 0.7} /> : null}
    </group>
  );
}

/** Projector / presentation screen on two legs with a thin frame. */
export function ProjectorScreen({
  wx,
  wz,
  fx,
  h,
  rotY,
  selected,
}: {
  wx: number;
  wz: number;
  fx: number;
  h: number;
  rotY: number;
  selected: boolean;
}) {
  const screenW = Math.max(0.9, fx);
  const screenH = screenW * 0.62;
  const bottom = Math.max(0.5, h - screenH);
  const legX = screenW * 0.42;
  return (
    <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
      {[-legX, legX].map((x, i) => (
        <mesh key={i} position={[x, bottom / 2, 0]} castShadow>
          <cylinderGeometry args={[0.022, 0.028, bottom, 14]} />
          <meshPhysicalMaterial
            color="#3a3a3e"
            roughness={0.45}
            metalness={0.6}
            envMapIntensity={0.8}
          />
        </mesh>
      ))}
      {/* foot bar */}
      <mesh position={[0, 0.02, 0]} castShadow>
        <boxGeometry args={[screenW * 0.96, 0.04, 0.16]} />
        <meshPhysicalMaterial
          color="#2f2f33"
          roughness={0.5}
          metalness={0.4}
          envMapIntensity={0.6}
        />
      </mesh>
      {/* frame */}
      <mesh position={[0, bottom + screenH / 2, -0.012]} castShadow receiveShadow>
        <RoundedBox args={[screenW + 0.06, screenH + 0.06, 0.04, 2, 0.02]} />
        <meshPhysicalMaterial
          color="#2a2a2e"
          roughness={0.5}
          metalness={0.3}
          envMapIntensity={0.7}
        />
      </mesh>
      {/* screen surface */}
      <mesh position={[0, bottom + screenH / 2, 0.012]} receiveShadow>
        <boxGeometry args={[screenW, screenH, 0.012]} />
        <meshPhysicalMaterial
          color="#f4f4f0"
          roughness={0.55}
          metalness={0.0}
          envMapIntensity={0.5}
        />
      </mesh>
      {selected ? <SelectionRing radius={screenW * 0.5} /> : null}
    </group>
  );
}

/** Draped doorway frame for entrance / exit. */
export function Doorway({
  wx,
  wz,
  fx,
  h,
  rotY,
  accent,
  selected,
}: {
  wx: number;
  wz: number;
  fx: number;
  h: number;
  rotY: number;
  accent: string;
  selected: boolean;
}) {
  const half = fx * 0.45;
  const postT = Math.min(0.1, fx * 0.12);
  return (
    <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
      {[-half, half].map((x, i) => (
        <mesh key={i} position={[x, h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[postT, h, postT]} />
          <meshPhysicalMaterial
            color="#efe9dd"
            roughness={0.6}
            metalness={0.04}
            envMapIntensity={0.6}
          />
        </mesh>
      ))}
      <mesh position={[0, h - postT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[fx * 0.9 + postT, postT, postT]} />
        <meshPhysicalMaterial
          color="#efe9dd"
          roughness={0.6}
          metalness={0.04}
          envMapIntensity={0.6}
        />
      </mesh>
      {/* sheer drape swag */}
      <mesh position={[0, h * 0.62, 0]}>
        <boxGeometry args={[fx * 0.84, h * 0.66, 0.02]} />
        <meshPhysicalMaterial
          color={accent}
          roughness={0.7}
          metalness={0.02}
          transparent
          opacity={0.4}
          sheen={0.5}
          envMapIntensity={0.5}
        />
      </mesh>
      {selected ? <SelectionRing radius={half * 1.1} /> : null}
    </group>
  );
}

/** Photo booth: draped backdrop, side posts, valance, and a floral hoop. */
export function PhotoBooth({
  wx,
  wz,
  fx,
  fz,
  rotY,
  accent,
  selected,
}: {
  wx: number;
  wz: number;
  fx: number;
  fz: number;
  rotY: number;
  accent: string;
  selected: boolean;
}) {
  const w = Math.max(1.0, fx);
  const boothH = 2.2;
  const postT = Math.min(0.12, w * 0.08);
  const backZ = -Math.max(0.3, fz) / 2;
  return (
    <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
      {/* curtain backdrop */}
      <mesh position={[0, boothH * 0.46, backZ]} castShadow receiveShadow>
        <RoundedBox args={[w, boothH * 0.92, 0.06, 2, 0.03]} />
        <meshPhysicalMaterial
          color={accent}
          roughness={0.7}
          metalness={0.02}
          sheen={0.6}
          sheenColor="#ffffff"
          envMapIntensity={0.5}
        />
      </mesh>
      {/* side posts */}
      {[-w / 2, w / 2].map((x, i) => (
        <mesh key={i} position={[x, boothH / 2, backZ]} castShadow>
          <cylinderGeometry args={[postT * 0.5, postT * 0.5, boothH, 14]} />
          <meshPhysicalMaterial
            color="#d9b25a"
            roughness={0.4}
            metalness={0.5}
            envMapIntensity={1.0}
          />
        </mesh>
      ))}
      {/* top valance bar */}
      <mesh position={[0, boothH, backZ]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[postT * 0.5, postT * 0.5, w + postT, 14]} />
        <meshPhysicalMaterial
          color="#d9b25a"
          roughness={0.4}
          metalness={0.5}
          envMapIntensity={1.0}
        />
      </mesh>
      {/* floral hoop in front of the backdrop */}
      <mesh position={[0, boothH * 0.55, backZ + 0.18]} castShadow>
        <torusGeometry args={[Math.min(0.5, w * 0.32), 0.05, 14, 36]} />
        <meshPhysicalMaterial
          color="#7d9b6a"
          roughness={0.7}
          metalness={0.03}
          envMapIntensity={0.5}
        />
      </mesh>
      {/* little floral accents on the hoop */}
      {[0.2, 1.6, 3.0, 4.6].map((a, i) => {
        const rr = Math.min(0.5, w * 0.32);
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * rr, boothH * 0.55 + Math.sin(a) * rr, backZ + 0.18]}
            castShadow
          >
            <icosahedronGeometry args={[0.07, 1]} />
            <meshPhysicalMaterial color={accent} roughness={0.65} envMapIntensity={0.5} />
          </mesh>
        );
      })}
      {selected ? <SelectionRing radius={w * 0.55} /> : null}
    </group>
  );
}

/** Solid wooden church pew: seat plank, tilted backrest, and side standards. */
export function ChurchPew({
  wx,
  wz,
  fx,
  fz,
  rotY,
  wood,
  selected,
}: {
  wx: number;
  wz: number;
  fx: number;
  fz: number;
  rotY: number;
  wood: string;
  selected: boolean;
}) {
  const w = Math.max(fx, 0.9);
  const d = Math.max(fz, 0.42);
  const seatY = 0.46;
  const backH = 0.46;
  const sideInset = w / 2 - 0.06;

  const woodMat = (
    <meshPhysicalMaterial
      color={wood}
      roughness={0.5}
      metalness={0.05}
      clearcoat={0.24}
      clearcoatRoughness={0.42}
      envMapIntensity={0.65}
      emissive={selected ? "#6b4c1a" : "#000000"}
      emissiveIntensity={selected ? 0.2 : 0}
    />
  );

  return (
    <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
      {/* solid end standards (front opening toward +Z) */}
      {[-sideInset, sideInset].map((x, i) => (
        <mesh
          key={`s-${i}`}
          position={[x, (seatY + backH) / 2, -d * 0.04]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.08, seatY + backH, d * 0.92]} />
          {woodMat}
        </mesh>
      ))}
      {/* low plinth that grounds the bench along its length */}
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.96, 0.1, d * 0.5]} />
        {woodMat}
      </mesh>
      {/* seat plank */}
      <mesh position={[0, seatY, 0.04]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.07, d * 0.62]} />
        {woodMat}
      </mesh>
      {/* solid backrest, slightly reclined */}
      <mesh
        position={[0, seatY + backH / 2, -d / 2 + 0.06]}
        rotation={[-0.1, 0, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[w, backH, 0.05]} />
        {woodMat}
      </mesh>
      {/* rounded capping rail */}
      <mesh position={[0, seatY + backH, -d / 2 + 0.03]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.07, 0.09]} />
        {woodMat}
      </mesh>
      {selected ? <SelectionRing radius={Math.max(w, d) / 2} /> : null}
    </group>
  );
}

/**
 * Sanctuary altar: a low predella step, a draped white altar table with a
 * coloured frontal, a stone mensa, and a standing cross flanked by candles and
 * flowers — the focal point of the church/cathedral scene.
 */
export function Altar({
  wx,
  wz,
  fx,
  fz,
  rotY,
  accent,
  selected,
}: {
  wx: number;
  wz: number;
  fx: number;
  fz: number;
  rotY: number;
  accent: string;
  selected: boolean;
}) {
  const theme = useVenueTheme();
  // The altar's own colour is usually a pale linen; if it's too light to read
  // against the white drape, fall back to a richer liturgical accent.
  const frontal = useMemo(() => {
    const c = new THREE.Color(accent);
    const lum = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
    return lum > 0.78 ? theme.accentHex : accent;
  }, [accent, theme.accentHex]);
  const w = Math.max(fx, 1.3);
  const d = Math.max(fz, 0.6);
  const mensaH = 0.94;
  const stepH = 0.12;
  const bodyTop = mensaH - 0.05;

  const linen = (
    <meshPhysicalMaterial
      color="#f7f3ea"
      roughness={0.82}
      metalness={0.02}
      sheen={0.55}
      sheenColor="#ffffff"
      sheenRoughness={0.55}
      clearcoat={0.05}
      envMapIntensity={0.6}
    />
  );
  const gold = (
    <meshPhysicalMaterial
      color="#caa15a"
      roughness={0.34}
      metalness={0.7}
      clearcoat={0.3}
      envMapIntensity={1.2}
    />
  );

  const bodyD = d * 0.74;
  const candleX = w * 0.3;

  return (
    <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
      {/* predella step */}
      <mesh position={[0, stepH / 2, 0]} castShadow receiveShadow>
        <RoundedBox args={[w + 0.7, stepH, d + 0.7, 2, 0.03]} />
        <meshPhysicalMaterial
          color="#7a1f2b"
          roughness={0.85}
          metalness={0.02}
          sheen={0.3}
          envMapIntensity={0.4}
        />
      </mesh>
      {/* draped altar body */}
      <mesh position={[0, (stepH + bodyTop) / 2, 0]} castShadow receiveShadow>
        <RoundedBox args={[w * 0.74, bodyTop - stepH, d * 0.74, 2, 0.03]} />
        {linen}
      </mesh>
      {/* coloured frontal (antependium) on the congregation side (+Z) */}
      <mesh position={[0, (stepH + bodyTop) / 2, bodyD / 2 + 0.012]}>
        <boxGeometry args={[w * 0.6, (bodyTop - stepH) * 0.74, 0.02]} />
        <meshPhysicalMaterial
          color={frontal}
          roughness={0.55}
          metalness={0.08}
          sheen={0.5}
          sheenColor="#ffffff"
          envMapIntensity={0.7}
        />
      </mesh>
      {/* gold trim band across the frontal */}
      <mesh position={[0, bodyTop - 0.12, bodyD / 2 + 0.02]}>
        <boxGeometry args={[w * 0.6, 0.03, 0.015]} />
        {gold}
      </mesh>
      {/* stone mensa (table top) */}
      <mesh position={[0, bodyTop + 0.03, 0]} castShadow receiveShadow>
        <RoundedBox args={[w * 0.84, 0.06, d * 0.84, 2, 0.02]} />
        <meshPhysicalMaterial
          color="#efe9dd"
          roughness={0.6}
          metalness={0.03}
          clearcoat={0.1}
          envMapIntensity={0.7}
        />
      </mesh>
      {/* standing cross at the rear of the mensa */}
      <group position={[0, mensaH + 0.06, -d * 0.22]}>
        <mesh position={[0, 0.24, 0]} castShadow>
          <boxGeometry args={[0.05, 0.5, 0.05]} />
          {gold}
        </mesh>
        <mesh position={[0, 0.34, 0]} castShadow>
          <boxGeometry args={[0.26, 0.05, 0.05]} />
          {gold}
        </mesh>
      </group>
      {/* flanking candlesticks with lit flames */}
      {[-candleX, candleX].map((x, i) => (
        <group key={`cd-${i}`} position={[x, mensaH + 0.06, -d * 0.08]}>
          <mesh position={[0, 0.02, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.05, 0.04, 12]} />
            {gold}
          </mesh>
          <mesh position={[0, 0.15, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.024, 0.24, 12]} />
            <meshPhysicalMaterial
              color="#f4ead2"
              roughness={0.6}
              metalness={0.02}
              envMapIntensity={0.5}
            />
          </mesh>
          <mesh position={[0, 0.31, 0]}>
            <sphereGeometry args={[0.02, 10, 10]} />
            <meshStandardMaterial
              color="#fff3d6"
              emissive="#ffcf86"
              emissiveIntensity={3}
              toneMapped={false}
            />
          </mesh>
          <pointLight
            position={[0, 0.33, 0]}
            intensity={1.2}
            distance={2.2}
            decay={2}
            color="#ffe2b0"
          />
        </group>
      ))}
      {/* altar flowers toward the front corners */}
      {[-w * 0.32, w * 0.32].map((x, i) => (
        <group key={`fl-${i}`} position={[x, bodyTop + 0.06, d * 0.12]}>
          <FloralArrangement variant="low" accent={frontal} />
        </group>
      ))}
      {selected ? <SelectionRing radius={Math.max(w, d) / 2 + 0.3} /> : null}
    </group>
  );
}

/** Open-sided sailcloth reception tent: corner poles + peaked fabric canopy.
 * Fabric is a true 4-face pyramid from the pole heads (avoids the scaled cone “floating roof”
 * gap where the cone base diamond did not meet rectangular pole corners). */
export function TentCanopy({
  wx,
  wz,
  fx,
  fz,
  rotY,
  selected,
}: {
  wx: number;
  wz: number;
  fx: number;
  fz: number;
  rotY: number;
  selected: boolean;
}) {
  const h = 2.7;
  const eaveH = h * 0.6;
  const px = (fx / 2) * 0.96;
  const pz = (fz / 2) * 0.96;

  const pyramidGeo = useMemo(() => {
    const positions = new Float32Array([
      -px,
      eaveH,
      -pz,
      px,
      eaveH,
      -pz,
      px,
      eaveH,
      pz,
      -px,
      eaveH,
      pz,
      0,
      h,
      0,
    ]);
    const index = new Uint16Array([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setIndex(new THREE.BufferAttribute(index, 1));
    geo.computeVertexNormals();
    return geo;
  }, [eaveH, h, px, pz]);

  useEffect(() => () => pyramidGeo.dispose(), [pyramidGeo]);

  const poles: [number, number, number][] = [
    [-px, eaveH / 2, -pz],
    [px, eaveH / 2, -pz],
    [-px, eaveH / 2, pz],
    [px, eaveH / 2, pz],
  ];
  return (
    <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
      {poles.map((p, i) => (
        <mesh key={`p-${i}`} position={p} castShadow>
          <cylinderGeometry args={[0.04, 0.05, eaveH, 12]} />
          <meshPhysicalMaterial
            color="#cdbfa6"
            roughness={0.5}
            metalness={0.22}
            envMapIntensity={0.6}
          />
        </mesh>
      ))}
      <mesh castShadow receiveShadow geometry={pyramidGeo}>
        <meshPhysicalMaterial
          color="#f6f0e4"
          side={THREE.DoubleSide}
          roughness={0.82}
          metalness={0.02}
          sheen={0.5}
          sheenColor="#ffffff"
          sheenRoughness={0.6}
          envMapIntensity={0.5}
        />
      </mesh>
      {selected ? <SelectionRing radius={Math.max(fx, fz) / 2} /> : null}
    </group>
  );
}
