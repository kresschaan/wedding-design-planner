import { RoundedBox } from "./rounded-box";
import { FloralArrangement, FlowerBlooms, LEAF_HEX } from "./FloralArrangement";
import { SelectionRing } from "./selection-ring";
import { DINING_TOP_Y, useVenueTheme } from "./venue-theme-context";
import { ThemedChair } from "./chairs";

/** Round reception table: linen apron, or bare wood in farm-style venues. */
export function RoundTable({
  wx,
  wz,
  fx,
  fz,
  rotY,
  accent,
  withCenterpiece,
  selected,
}: {
  wx: number;
  wz: number;
  fx: number;
  fz: number;
  rotY: number;
  accent: string;
  withCenterpiece: boolean;
  selected: boolean;
}) {
  const theme = useVenueTheme();
  const linen = (
    <meshPhysicalMaterial
      color={theme.linenHex}
      roughness={0.82}
      metalness={0.02}
      sheen={0.5}
      sheenColor="#ffffff"
      sheenRoughness={0.6}
      clearcoat={0.04}
      envMapIntensity={0.6}
    />
  );

  const r = (Math.min(fx, fz) / 2) * 0.94;
  const topY = DINING_TOP_Y;
  const legH = topY - 0.02;
  const legR = 0.026;
  const legInset = r * 0.78;
  const legs: [number, number, number][] = [
    [-legInset, legH / 2, -legInset],
    [legInset, legH / 2, -legInset],
    [-legInset, legH / 2, legInset],
    [legInset, legH / 2, legInset],
  ];

  if (theme.woodFarmTables) {
    const woodMat = (
      <meshPhysicalMaterial
        color={theme.woodHex}
        roughness={0.62}
        metalness={0.05}
        clearcoat={0.14}
        clearcoatRoughness={0.5}
        envMapIntensity={0.55}
      />
    );
    return (
      <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
        {legs.map((p, i) => (
          <mesh key={`leg-${i}`} position={p} castShadow receiveShadow>
            <cylinderGeometry args={[legR, legR * 0.85, legH, 10]} />
            {woodMat}
          </mesh>
        ))}
        <mesh position={[0, topY, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[r, r, 0.06, 48]} />
          {woodMat}
        </mesh>
        {withCenterpiece ? (
          <group position={[0, topY + 0.04, 0]}>
            <FloralArrangement variant="low" accent={accent} />
          </group>
        ) : null}
        {selected ? <SelectionRing radius={r * 1.08} /> : null}
      </group>
    );
  }

  const apronH = 0.2;
  return (
    <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
      {legs.map((p, i) => (
        <mesh key={`leg-${i}`} position={p} castShadow receiveShadow>
          <cylinderGeometry args={[legR, legR * 0.85, legH, 12]} />
          <meshPhysicalMaterial
            color="#5a4632"
            roughness={0.55}
            metalness={0.18}
            envMapIntensity={0.5}
          />
        </mesh>
      ))}
      {/* lap-length linen apron — not a floor-length skirt */}
      <mesh position={[0, topY - apronH / 2 - 0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r * 0.98, r * 1.02, apronH, 48]} />
        {linen}
      </mesh>
      <mesh position={[0, topY, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r * 1.03, r * 1.03, 0.04, 48]} />
        <meshPhysicalMaterial
          color={theme.tabletopHex}
          roughness={0.68}
          metalness={0.02}
          envMapIntensity={0.6}
        />
      </mesh>
      <mesh position={[0, topY + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r * 0.98, 0.01, 8, 48]} />
        <meshPhysicalMaterial
          color={accent}
          roughness={0.5}
          metalness={0.08}
          sheen={0.5}
          envMapIntensity={0.7}
        />
      </mesh>
      {withCenterpiece ? (
        <group position={[0, topY + 0.04, 0]}>
          <FloralArrangement variant="low" accent={accent} />
        </group>
      ) : null}
      {selected ? <SelectionRing radius={r * 1.08} /> : null}
    </group>
  );
}

/**
 * The couple's head table: a wide draped table with a floral garland along the
 * front, centerpieces, and two chairs behind it facing the room / stage.
 */
export function SweetheartTable({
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
  const w = Math.max(fx, 1.45);
  const d = Math.max(fz, 0.58);
  const topH = DINING_TOP_Y;
  const clothH = 0.28;
  const legH = topH - 0.02;
  const legR = 0.022;
  const legInsetX = w / 2 - 0.1;
  const legInsetZ = d / 2 - 0.09;

  const linen = (
    <meshPhysicalMaterial
      color={theme.linenHex}
      roughness={0.82}
      metalness={0.02}
      sheen={0.5}
      sheenColor="#ffffff"
      sheenRoughness={0.6}
      clearcoat={0.04}
      envMapIntensity={0.6}
    />
  );

  const chairOffset = Math.min(0.42, w * 0.24);
  const chairs = [
    { x: -chairOffset, z: d / 2 + 0.3 },
    { x: chairOffset, z: d / 2 + 0.3 },
  ];
  const legs: [number, number, number][] = [
    [-legInsetX, legH / 2, -legInsetZ],
    [legInsetX, legH / 2, -legInsetZ],
    [-legInsetX, legH / 2, legInsetZ],
    [legInsetX, legH / 2, legInsetZ],
  ];

  // Floral garland draping along the front (-Z) top edge.
  const garlandN = Math.max(4, Math.round(w / 0.26));

  return (
    // +PI so the couple's seats face the dance floor / room rather than the
    // stage behind the head table (rotate further in the 2D editor if needed).
    <group position={[wx, 0, wz]} rotation={[0, rotY + Math.PI, 0]}>
      {/* legs */}
      {legs.map((p, i) => (
        <mesh key={`leg-${i}`} position={p} castShadow receiveShadow>
          <cylinderGeometry args={[legR, legR * 0.85, legH, 12]} />
          <meshPhysicalMaterial
            color="#5a4632"
            roughness={0.55}
            metalness={0.18}
            envMapIntensity={0.5}
          />
        </mesh>
      ))}
      {/* lap-length cloth (top at topH, drapes partway so the legs show) */}
      <mesh position={[0, topH - clothH / 2, 0]} castShadow receiveShadow>
        <RoundedBox args={[w, clothH, d, 2, 0.03]} />
        {linen}
      </mesh>
      {/* tabletop surface */}
      <mesh position={[0, topH, 0]} castShadow receiveShadow>
        <RoundedBox args={[w + 0.06, 0.045, d + 0.06, 2, 0.025]} />
        <meshPhysicalMaterial
          color={theme.tabletopHex}
          roughness={0.68}
          metalness={0.02}
          envMapIntensity={0.6}
        />
      </mesh>
      {/* runner down the length */}
      <mesh position={[0, topH + 0.03, 0]}>
        <boxGeometry args={[w * 0.92, 0.012, d * 0.34]} />
        <meshPhysicalMaterial
          color={accent}
          roughness={0.5}
          metalness={0.06}
          sheen={0.55}
          envMapIntensity={0.75}
        />
      </mesh>
      {/* floral garland along the front edge */}
      {Array.from({ length: garlandN }).map((_, i) => {
        const x = (i / (garlandN - 1) - 0.5) * w * 0.92;
        return (
          <group key={`g-${i}`} position={[x, topH - 0.04, -d / 2 + 0.02]} scale={[1, 0.85, 0.7]}>
            <FlowerBlooms radius={0.085} count={8} />
          </group>
        );
      })}
      {/* two low centerpieces on the table */}
      <group position={[-w * 0.22, topH + 0.02, 0]}>
        <FloralArrangement variant="low" accent={accent} />
      </group>
      <group position={[w * 0.22, topH + 0.02, 0]}>
        <FloralArrangement variant="low" accent={accent} />
      </group>
      {/* the couple's chairs, behind the table, facing the room */}
      {chairs.map((c, i) => (
        <ThemedChair key={`c-${i}`} wx={c.x} wz={c.z} fx={0.52} fz={0.52} rotY={0} />
      ))}
      {selected ? <SelectionRing radius={Math.max(w, d) / 2} /> : null}
    </group>
  );
}

/**
 * Low legged banquet table (rectangular / VIP / reserved): a thin top on visible
 * legs with a lap-length cloth so it reads as a table, not a tall draped counter.
 * Optional floral centerpieces down its length.
 */
export function LeggedBanquetTable({
  wx,
  wz,
  fx,
  fz,
  rotY,
  accent,
  selected,
  withCenterpiece = true,
}: {
  wx: number;
  wz: number;
  fx: number;
  fz: number;
  rotY: number;
  accent: string;
  selected: boolean;
  withCenterpiece?: boolean;
}) {
  const theme = useVenueTheme();
  const w = Math.max(fx, 1.0);
  const d = Math.max(fz, 0.68);
  const topH = DINING_TOP_Y;
  const clothH = 0.28;
  const legH = topH - 0.02;
  const legR = 0.022;
  const legInsetX = w / 2 - 0.1;
  const legInsetZ = d / 2 - 0.09;

  const linen = (
    <meshPhysicalMaterial
      color={theme.linenHex}
      roughness={0.82}
      metalness={0.02}
      sheen={0.5}
      sheenColor="#ffffff"
      sheenRoughness={0.6}
      clearcoat={0.04}
      envMapIntensity={0.6}
    />
  );

  const legs: [number, number, number][] = [
    [-legInsetX, legH / 2, -legInsetZ],
    [legInsetX, legH / 2, -legInsetZ],
    [-legInsetX, legH / 2, legInsetZ],
    [legInsetX, legH / 2, legInsetZ],
  ];

  const longLen = Math.max(w, d);
  const cpN = longLen > 2.2 ? 3 : longLen > 1.3 ? 2 : 1;
  const along = w >= d;
  const cpSpan = longLen * 0.6;

  const centerpieces = withCenterpiece
    ? Array.from({ length: cpN }).map((_, i) => {
        const t = cpN === 1 ? 0 : (i / (cpN - 1) - 0.5) * cpSpan;
        return (
          <group key={`cp-${i}`} position={[along ? t : 0, topH + 0.02, along ? 0 : t]}>
            <FloralArrangement variant="low" accent={accent} />
          </group>
        );
      })
    : null;

  // Garden / rustic: an exposed natural-wood farm table with trestle legs and a
  // greenery runner instead of a draped linen cloth.
  if (theme.woodFarmTables) {
    const woodMat = (
      <meshPhysicalMaterial
        color={theme.woodHex}
        roughness={0.62}
        metalness={0.05}
        clearcoat={0.14}
        clearcoatRoughness={0.5}
        envMapIntensity={0.55}
      />
    );
    const trestleX = w / 2 - 0.18;
    return (
      <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
        {/* two trestle leg frames */}
        {[-trestleX, trestleX].map((x, i) => (
          <group key={`tr-${i}`} position={[x, 0, 0]}>
            <mesh position={[0, legH / 2, -legInsetZ]} castShadow receiveShadow>
              <boxGeometry args={[0.06, legH, 0.06]} />
              {woodMat}
            </mesh>
            <mesh position={[0, legH / 2, legInsetZ]} castShadow receiveShadow>
              <boxGeometry args={[0.06, legH, 0.06]} />
              {woodMat}
            </mesh>
            {/* foot + top crossbars of the trestle */}
            <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.06, 0.06, d * 0.92]} />
              {woodMat}
            </mesh>
            <mesh position={[0, legH - 0.03, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.06, 0.06, d * 0.82]} />
              {woodMat}
            </mesh>
          </group>
        ))}
        {/* lengthwise stretcher between the trestles */}
        <mesh position={[0, legH * 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={along ? [w * 0.7, 0.05, 0.05] : [0.05, 0.05, d * 0.7]} />
          {woodMat}
        </mesh>
        {/* thick plank top */}
        <mesh position={[0, topH, 0]} castShadow receiveShadow>
          <RoundedBox args={[w, 0.06, d, 2, 0.02]} />
          {woodMat}
        </mesh>
        {/* greenery runner */}
        <mesh position={[0, topH + 0.04, 0]}>
          <boxGeometry args={along ? [w * 0.9, 0.018, d * 0.26] : [w * 0.26, 0.018, d * 0.9]} />
          <meshPhysicalMaterial
            color={LEAF_HEX}
            roughness={0.7}
            metalness={0.02}
            sheen={0.4}
            envMapIntensity={0.5}
          />
        </mesh>
        {centerpieces}
        {selected ? <SelectionRing radius={Math.max(w, d) / 2} /> : null}
      </group>
    );
  }

  return (
    <group position={[wx, 0, wz]} rotation={[0, rotY, 0]}>
      {legs.map((p, i) => (
        <mesh key={`leg-${i}`} position={p} castShadow receiveShadow>
          <cylinderGeometry args={[legR, legR * 0.85, legH, 12]} />
          <meshPhysicalMaterial
            color="#5a4632"
            roughness={0.55}
            metalness={0.18}
            envMapIntensity={0.5}
          />
        </mesh>
      ))}
      <mesh position={[0, topH - clothH / 2, 0]} castShadow receiveShadow>
        <RoundedBox args={[w, clothH, d, 2, 0.03]} />
        {linen}
      </mesh>
      <mesh position={[0, topH, 0]} castShadow receiveShadow>
        <RoundedBox args={[w + 0.06, 0.045, d + 0.06, 2, 0.025]} />
        <meshPhysicalMaterial
          color={theme.tabletopHex}
          roughness={0.68}
          metalness={0.02}
          envMapIntensity={0.6}
        />
      </mesh>
      <mesh position={[0, topH + 0.03, 0]}>
        <boxGeometry args={along ? [w * 0.92, 0.012, d * 0.34] : [w * 0.34, 0.012, d * 0.92]} />
        <meshPhysicalMaterial
          color={accent}
          roughness={0.5}
          metalness={0.06}
          sheen={0.55}
          envMapIntensity={0.75}
        />
      </mesh>
      {centerpieces}
      {selected ? <SelectionRing radius={Math.max(w, d) / 2} /> : null}
    </group>
  );
}
