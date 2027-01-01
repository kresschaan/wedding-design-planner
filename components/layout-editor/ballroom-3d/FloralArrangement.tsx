import { useMemo } from "react";

const BLOOM_PALETTE = ["#f3c4d2", "#fbe8ee", "#ffffff", "#e7a9bd", "#f6d6b8", "#efc6d6"];

export const LEAF_HEX = "#6f8f5e";

/** A rounded dome of blooms (roses) with greenery filler, modeled at local origin. */
export function FlowerBlooms({ radius, count }: { radius: number; count: number }) {
  const blooms = useMemo(() => {
    const ga = Math.PI * (3 - Math.sqrt(5));
    const arr: { p: [number, number, number]; s: number; c: string }[] = [];
    for (let i = 0; i < count; i++) {
      const yy = 1 - (i / Math.max(1, count - 1)) * 0.82; // top -> sides of a dome
      const rr = Math.sqrt(Math.max(0, 1 - yy * yy));
      const theta = ga * i;
      arr.push({
        p: [
          Math.cos(theta) * rr * radius,
          yy * radius * 0.85 + radius * 0.08,
          Math.sin(theta) * rr * radius,
        ],
        s: radius * (0.24 + ((i * 7) % 5) * 0.018),
        c: BLOOM_PALETTE[i % BLOOM_PALETTE.length],
      });
    }
    return arr;
  }, [radius, count]);

  return (
    <group>
      {blooms.map((b, i) => (
        <mesh key={i} position={b.p} castShadow>
          <icosahedronGeometry args={[b.s, 1]} />
          <meshPhysicalMaterial
            color={b.c}
            roughness={0.6}
            metalness={0.02}
            sheen={0.6}
            sheenColor="#ffffff"
            sheenRoughness={0.5}
            envMapIntensity={0.6}
          />
        </mesh>
      ))}
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh
            key={`leaf-${i}`}
            position={[Math.cos(a) * radius * 0.96, radius * 0.06, Math.sin(a) * radius * 0.96]}
            rotation={[Math.PI / 2.4, 0, -a]}
            castShadow
          >
            <coneGeometry args={[radius * 0.16, radius * 0.55, 6]} />
            <meshPhysicalMaterial
              color={LEAF_HEX}
              roughness={0.72}
              metalness={0.02}
              envMapIntensity={0.5}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/**
 * Procedural floral display, modeled with its base at local y=0.
 * "stand" = tall footed-vase arrangement (decor); "low" = table centerpiece.
 */
export function FloralArrangement({
  variant,
  accent,
}: {
  variant: "stand" | "low";
  accent: string;
}) {
  const vaseMat = (
    <meshPhysicalMaterial
      color="#efe7d6"
      roughness={0.28}
      metalness={0.06}
      clearcoat={0.5}
      clearcoatRoughness={0.25}
      envMapIntensity={0.9}
    />
  );

  if (variant === "stand") {
    const vaseH = 0.5;
    return (
      <group>
        <mesh position={[0, 0.025, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.13, 0.05, 20]} />
          {vaseMat}
        </mesh>
        <mesh position={[0, vaseH * 0.5 + 0.03, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.045, vaseH, 20]} />
          {vaseMat}
        </mesh>
        <mesh position={[0, vaseH + 0.09, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.07, 0.13, 24]} />
          {vaseMat}
        </mesh>
        {/* accent ribbon at the bowl rim */}
        <mesh position={[0, vaseH + 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.16, 0.012, 8, 32]} />
          <meshPhysicalMaterial
            color={accent}
            roughness={0.5}
            metalness={0.1}
            sheen={0.5}
            envMapIntensity={0.7}
          />
        </mesh>
        <group position={[0, vaseH + 0.2, 0]}>
          <FlowerBlooms radius={0.24} count={30} />
        </group>
      </group>
    );
  }

  return (
    <group>
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.08, 0.06, 24]} />
        {vaseMat}
      </mesh>
      <mesh position={[0, 0.065, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.1, 0.009, 8, 28]} />
        <meshPhysicalMaterial
          color={accent}
          roughness={0.5}
          metalness={0.1}
          sheen={0.5}
          envMapIntensity={0.7}
        />
      </mesh>
      <group position={[0, 0.085, 0]}>
        <FlowerBlooms radius={0.155} count={20} />
      </group>
    </group>
  );
}
