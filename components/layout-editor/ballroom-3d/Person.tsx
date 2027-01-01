/** A simple stylized guest for scale / presence. Faces -Z (into the room). */
export function Person({
  position,
  color = "#5b6b86",
  heightMeters = 1.0,
}: {
  position: [number, number, number];
  color?: string;
  heightMeters?: number;
}) {
  const skin = "#e8c4a0";
  // The figure is modeled ~1.635 m tall intrinsically; scale it to the desired
  // height so it reads proportionally next to the (sub-scale) chairs & tables.
  const s = heightMeters / 1.635;
  return (
    <group position={position} scale={s}>
      {/* legs */}
      <mesh position={[-0.07, 0.34, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.05, 0.68, 12]} />
        <meshPhysicalMaterial color="#2f3645" roughness={0.7} envMapIntensity={0.5} />
      </mesh>
      <mesh position={[0.07, 0.34, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.05, 0.68, 12]} />
        <meshPhysicalMaterial color="#2f3645" roughness={0.7} envMapIntensity={0.5} />
      </mesh>
      {/* torso */}
      <mesh position={[0, 0.98, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.16, 0.62, 16]} />
        <meshPhysicalMaterial color={color} roughness={0.62} sheen={0.4} envMapIntensity={0.6} />
      </mesh>
      {/* arms */}
      <mesh position={[-0.18, 0.98, 0]} rotation={[0, 0, 0.18]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.56, 12]} />
        <meshPhysicalMaterial color={color} roughness={0.62} envMapIntensity={0.6} />
      </mesh>
      <mesh position={[0.18, 0.98, 0]} rotation={[0, 0, -0.18]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.56, 12]} />
        <meshPhysicalMaterial color={color} roughness={0.62} envMapIntensity={0.6} />
      </mesh>
      {/* neck + head */}
      <mesh position={[0, 1.34, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.05, 0.08, 10]} />
        <meshPhysicalMaterial color={skin} roughness={0.6} envMapIntensity={0.5} />
      </mesh>
      <mesh position={[0, 1.46, 0]} castShadow>
        <sphereGeometry args={[0.11, 24, 24]} />
        <meshPhysicalMaterial color={skin} roughness={0.55} envMapIntensity={0.5} />
      </mesh>
      <mesh position={[0, 1.52, -0.01]} castShadow>
        <sphereGeometry args={[0.115, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshPhysicalMaterial color="#3a2f28" roughness={0.7} envMapIntensity={0.4} />
      </mesh>
    </group>
  );
}
