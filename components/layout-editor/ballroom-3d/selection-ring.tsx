export function SelectionRing({ radius }: { radius: number }) {
  return (
    <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[radius * 0.98, radius * 1.16, 44]} />
      <meshBasicMaterial color="#caa15a" transparent opacity={0.85} depthWrite={false} />
    </mesh>
  );
}
