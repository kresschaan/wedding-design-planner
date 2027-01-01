import { useMemo } from "react";

type AntlerBone = { x: number; y: number; len: number; ang: number; r0: number; r1: number };

/** One antler arm laid out in a local vertical plane (x = outward, y = up). */
function buildAntlerArm(): { bones: AntlerBone[]; tips: { x: number; y: number }[] } {
  const bones: AntlerBone[] = [];
  const joints: { x: number; y: number }[] = [{ x: 0, y: 0 }];
  let x = 0;
  let y = 0;
  const segs = [
    { len: 0.3, ang: 0.22, r0: 0.04, r1: 0.032 },
    { len: 0.26, ang: 0.62, r0: 0.032, r1: 0.024 },
    { len: 0.22, ang: 1.02, r0: 0.024, r1: 0.013 },
  ];
  for (const s of segs) {
    bones.push({ x, y, ...s });
    x += Math.cos(s.ang) * s.len;
    y += Math.sin(s.ang) * s.len;
    joints.push({ x, y });
  }
  const tips: { x: number; y: number }[] = [{ x, y }];
  const tineDefs = [
    { j: 1, len: 0.19, ang: 1.18, r0: 0.02, r1: 0.011 },
    { j: 2, len: 0.15, ang: 1.38, r0: 0.016, r1: 0.01 },
  ];
  for (const t of tineDefs) {
    const b = joints[t.j];
    bones.push({ x: b.x, y: b.y, len: t.len, ang: t.ang, r0: t.r0, r1: t.r1 });
    tips.push({ x: b.x + Math.cos(t.ang) * t.len, y: b.y + Math.sin(t.ang) * t.len });
  }
  return { bones, tips };
}

const ANTLER_BONE = "#b79a6b";

function AntlerChandelier({ scale = 1.25 }: { scale?: number }) {
  const arms = 8;
  const { bones, tips } = useMemo(() => buildAntlerArm(), []);

  const boneMat = (
    <meshPhysicalMaterial
      color={ANTLER_BONE}
      emissive="#3a2c18"
      emissiveIntensity={0.12}
      roughness={0.52}
      metalness={0.18}
      clearcoat={0.3}
      clearcoatRoughness={0.4}
      envMapIntensity={0.8}
    />
  );

  return (
    <group scale={scale}>
      {/* downrod + central hub */}
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.016, 0.016, 0.4, 8]} />
        <meshPhysicalMaterial
          color="#43321d"
          roughness={0.5}
          metalness={0.5}
          envMapIntensity={0.7}
        />
      </mesh>
      <mesh castShadow position={[0, 0.05, 0]}>
        <sphereGeometry args={[0.1, 20, 16]} />
        {boneMat}
      </mesh>

      {Array.from({ length: arms }).map((_, ai) => {
        const az = (ai / arms) * Math.PI * 2;
        return (
          <group key={ai} rotation={[0, az, 0]}>
            {bones.map((b, bi) => (
              <mesh
                key={bi}
                castShadow
                position={[
                  b.x + (Math.cos(b.ang) * b.len) / 2,
                  b.y + (Math.sin(b.ang) * b.len) / 2,
                  0,
                ]}
                rotation={[0, 0, b.ang - Math.PI / 2]}
              >
                <cylinderGeometry args={[b.r1, b.r0, b.len, 8]} />
                {boneMat}
              </mesh>
            ))}
            {tips.map((t, ti) => (
              <group key={ti} position={[t.x, t.y + 0.02, 0]}>
                <mesh>
                  <sphereGeometry args={[0.026, 14, 12]} />
                  <meshStandardMaterial
                    color="#fff3d6"
                    emissive="#ffcf86"
                    emissiveIntensity={2.6}
                    toneMapped={false}
                  />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}

      <pointLight position={[0, 0.1, 0]} intensity={16} distance={0} decay={1.9} color="#ffe2b0" />
    </group>
  );
}

export function ChandelierGroup({ roomSpan }: { roomSpan: number }) {
  const positions = useMemo(() => {
    const s = Math.min(roomSpan * 0.32, 4.2);
    return [
      [s, 2.5, s],
      [-s, 2.5, s],
      [s, 2.5, -s],
      [-s, 2.5, -s],
      [0, 2.58, 0],
    ] as [number, number, number][];
  }, [roomSpan]);

  return (
    <group>
      {positions.map((p, i) => (
        <group key={i} position={p}>
          <AntlerChandelier scale={i === 4 ? 1.4 : 1.2} />
        </group>
      ))}
    </group>
  );
}
