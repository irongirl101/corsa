import { OrbitControls, Text } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type * as THREE from "three";
import { ClientOnly } from "~/components/ClientOnly";
import { useTeamColors } from "~/lib/useTeamColors";

interface TrophyMeshProps {
  leaderHandle: string;
  leaderPoints: number;
  accent: string;
  secondary: string;
}

function TrophyMesh({ leaderHandle, leaderPoints, accent, secondary }: TrophyMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.35;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.8;
      ringRef.current.position.y = 1.65 + Math.sin(state.clock.elapsedTime * 1.8) * 0.06;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.75, 0]}>
      {/* Base Plinth Tier 1 */}
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.92, 1.04, 0.28, 8]} />
        <meshStandardMaterial color="#151618" metalness={0.7} roughness={0.28} />
      </mesh>

      {/* Base Plinth Tier 2 */}
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.74, 0.84, 0.3, 8]} />
        <meshStandardMaterial color="#1d1e22" metalness={0.8} roughness={0.22} />
      </mesh>

      {/* Etched Leader Plaque */}
      <mesh position={[0, 0.42, 0.78]}>
        <boxGeometry args={[1.05, 0.22, 0.05]} />
        <meshStandardMaterial color={accent} metalness={0.6} roughness={0.25} />
      </mesh>
      <Text
        position={[0, 0.45, 0.815]}
        fontSize={0.085}
        color="#111112"
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
      >
        {`@${leaderHandle.toUpperCase()}`}
      </Text>
      <Text
        position={[0, 0.36, 0.815]}
        fontSize={0.065}
        color="#111112"
        anchorX="center"
        anchorY="middle"
      >
        {`${leaderPoints} PTS // 2026`}
      </Text>

      {/* Stem */}
      <mesh position={[0, 0.82, 0]}>
        <cylinderGeometry args={[0.16, 0.34, 0.56, 24]} />
        <meshPhysicalMaterial
          color="#d8dce0"
          metalness={0.95}
          roughness={0.12}
          clearcoat={1}
        />
      </mesh>

      {/* Sculpted Championship Cup */}
      <mesh position={[0, 1.48, 0]}>
        <cylinderGeometry args={[0.72, 0.24, 0.92, 32, 1, true]} />
        <meshPhysicalMaterial
          color="#e8ecf0"
          metalness={0.96}
          roughness={0.09}
          clearcoat={1}
          side={2}
        />
      </mesh>

      {/* Inner Cup Core Glow */}
      <mesh position={[0, 1.48, 0]}>
        <cylinderGeometry args={[0.64, 0.2, 0.82, 28]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={0.35}
          metalness={0.4}
          roughness={0.2}
        />
      </mesh>

      {/* Twin Swept Aero Handles */}
      <mesh position={[-0.74, 1.48, 0]} rotation={[0, 0, Math.PI / 8]}>
        <torusGeometry args={[0.26, 0.045, 14, 36, Math.PI * 1.15]} />
        <meshPhysicalMaterial color={accent} metalness={0.85} roughness={0.15} />
      </mesh>
      <mesh position={[0.74, 1.48, 0]} rotation={[0, Math.PI, Math.PI / 8]}>
        <torusGeometry args={[0.26, 0.045, 14, 36, Math.PI * 1.15]} />
        <meshPhysicalMaterial color={accent} metalness={0.85} roughness={0.15} />
      </mesh>

      {/* Floating WCC Halo Ring */}
      <mesh ref={ringRef} position={[0, 1.65, 0]} rotation={[Math.PI / 2.2, 0.2, 0]}>
        <torusGeometry args={[0.98, 0.025, 16, 64]} />
        <meshStandardMaterial
          color={secondary}
          emissive={secondary}
          emissiveIntensity={0.85}
        />
      </mesh>
    </group>
  );
}

interface Trophy3DProps {
  leaderHandle: string;
  leaderPoints: number;
  className?: string;
}

export function Trophy3D({
  leaderHandle,
  leaderPoints,
  className = "h-[440px] w-full",
}: Trophy3DProps) {
  const { accent, secondary } = useTeamColors();

  return (
    <div className={className}>
      <ClientOnly
        fallback={
          <div className="flex h-full w-full items-center justify-center font-mono text-xs text-canvas-silver">
            LOADING 3D WCC TROPHY...
          </div>
        }
      >
        {() => (
          <Canvas camera={{ position: [0, 0.65, 4.4], fov: 38 }} dpr={[1, 2]}>
            <ambientLight intensity={0.7} />
            <directionalLight position={[4, 7, 5]} intensity={2.4} color="#ffffff" />
            <pointLight position={[-4, 3, 4]} intensity={2.6} color={accent} />
            <pointLight position={[3, -2, -3]} intensity={1.6} color={secondary} />
            <TrophyMesh
              leaderHandle={leaderHandle}
              leaderPoints={leaderPoints}
              accent={accent}
              secondary={secondary}
            />
            <OrbitControls enableZoom={false} enablePan={false} />
          </Canvas>
        )}
      </ClientOnly>
    </div>
  );
}
