import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { ClientOnly } from "~/components/ClientOnly";
import { useTeamColors } from "~/lib/useTeamColors";

const TRACK_WAYPOINTS: Record<string, Array<[number, number, number]>> = {
  bahrain: [[-1.5, 0, -0.5], [1.1, 0, -0.6], [1.4, 0.05, 0.0], [0.4, 0.08, 0.3], [0.9, 0.04, 0.9], [-0.4, 0, 1.0], [-1.3, 0.05, 0.4]],
  jeddah: [[-1.8, 0, 0.1], [-0.8, 0.04, -0.3], [0.2, 0.02, -0.6], [1.4, 0.05, -0.3], [1.7, 0.04, 0.2], [0.6, 0, 0.4], [-0.6, 0.03, 0.6], [-1.6, 0, 0.4]],
  melbourne: [[-1.4, 0, 0.6], [0.6, 0.04, 0.8], [1.5, 0.06, 0.2], [1.1, 0.02, -0.7], [-0.2, 0.05, -0.9], [-1.1, 0, -0.4], [-1.5, 0.03, 0.1]],
  suzuka: [[-1.5, 0, -0.5], [-0.8, 0.1, -1.0], [-0.2, 0.06, -0.3], [0.4, 0.16, 0.4], [1.3, 0.08, 0.9], [1.5, 0, 0], [0.6, -0.05, -0.5], [-0.2, 0.12, 0.4], [-1.2, 0.04, 0.7]],
  shanghai: [[-1.5, 0, -0.2], [-0.9, 0.08, -0.9], [0.1, 0.04, -0.5], [1.4, 0, -0.7], [1.5, 0.06, 0.4], [0.3, 0.08, 0.9], [-0.8, 0.02, 0.6]],
  miami: [[-1.6, 0, 0.4], [-0.3, 0.04, 0.8], [1.3, 0.05, 0.5], [1.4, 0.02, -0.4], [0.2, 0.08, -0.9], [-0.9, 0.04, -0.5], [-1.5, 0, -0.1]],
  montreal: [[-1.7, 0, 0.2], [-0.4, 0.04, -0.4], [1.2, 0.05, -0.5], [1.7, 0.02, 0.0], [0.8, 0.04, 0.5], [-0.6, 0.02, 0.5], [-1.6, 0, 0.4]],
  monaco: [[-1.4, 0, 0.6], [-0.5, 0.18, 0.9], [0.5, 0.25, 0.6], [1.3, 0.14, 0.9], [1.5, 0, 0.1], [0.7, -0.04, -0.5], [0.1, 0, -0.9], [-1.0, 0.04, -0.6], [-1.5, 0, -0.1]],
  portimao: [[-1.4, 0.12, -0.5], [-0.2, -0.08, -0.9], [1.1, 0.16, -0.5], [1.4, 0.04, 0.4], [0.4, -0.06, 0.9], [-0.7, 0.14, 0.6], [-1.4, 0.02, 0.1]],
  silverstone: [[-1.4, 0, -0.6], [-0.4, 0.08, -1.1], [0.8, 0.05, -0.9], [1.4, 0, -0.2], [1.1, 0.06, 0.7], [0.3, 0.1, 0.4], [-0.1, 0, 1.1], [-1.1, 0.04, 0.8], [-1.5, 0, 0.1]],
  spielberg: [[-1.4, 0, 0.5], [-0.3, 0.22, -0.8], [1.1, 0.18, -0.7], [1.4, 0.04, 0.2], [0.5, -0.04, 0.8], [-0.9, 0.02, 0.8]],
  spa: [[-1.4, 0.06, 0.7], [-0.8, 0.24, -0.2], [0.4, 0.18, -1.0], [1.5, 0.06, -0.6], [1.2, -0.06, 0.4], [0.2, 0, 0.9], [-0.9, 0.04, 1.0]],
  budapest: [[-1.3, 0, -0.7], [0.6, 0.08, -0.9], [1.4, 0.12, -0.1], [0.8, 0.06, 0.8], [-0.4, 0.04, 0.9], [-0.9, 0.08, 0.2], [-1.4, 0, 0.2]],
  monza: [[-1.6, 0, 0.5], [0.9, 0, 0.5], [1.5, 0.06, 0.2], [1.3, 0.1, -0.7], [0.2, 0.04, -0.9], [-0.7, 0, -0.5], [-1.4, 0.05, -0.6], [-1.7, 0, 0]],
  madrid: [[-1.5, 0, 0.4], [-0.5, 0.1, -0.7], [0.8, 0.14, -0.8], [1.5, 0.06, 0.1], [0.7, 0.04, 0.9], [-0.6, 0.08, 0.8], [-1.4, 0, 0.7]],
  baku: [[-1.7, 0, 0.4], [0.9, 0, 0.4], [1.6, 0.04, -0.1], [1.1, 0.12, -0.8], [-0.4, 0.08, -0.8], [-1.2, 0.02, -0.3], [-1.6, 0, -0.2]],
  istanbul: [[-1.5, 0.04, 0.6], [-0.5, 0.14, -0.8], [0.8, 0.1, -0.9], [1.4, 0.02, -0.1], [0.9, -0.04, 0.8], [-0.5, 0.06, 0.9]],
  singapore: [[-1.5, 0, 0.5], [-0.3, 0.04, 0.9], [1.1, 0.06, 0.6], [1.4, 0.02, -0.3], [0.4, 0.05, -0.8], [-0.8, 0.03, -0.6], [-1.4, 0, -0.1]],
  austin: [[-1.4, 0, 0.7], [-0.9, 0.24, -0.5], [0.3, 0.06, -0.9], [1.4, 0.08, -0.4], [1.1, 0.04, 0.6], [0.0, 0.02, 0.8], [-0.8, 0.06, 0.5]],
  "mexico city": [[-1.6, 0, 0.3], [0.8, 0, 0.5], [1.5, 0.04, -0.2], [0.8, 0.06, -0.8], [-0.6, 0.04, -0.7], [-1.4, 0.02, -0.3]],
  "sao paulo": [[-1.3, 0.12, 0.6], [-0.4, -0.08, -0.8], [0.9, 0.06, -0.9], [1.3, 0.04, 0.2], [0.4, 0.1, 0.8], [-0.7, 0.04, 0.6]],
  "las vegas": [[-1.7, 0, -0.3], [0.9, 0, -0.5], [1.6, 0.03, 0.2], [0.7, 0.04, 0.7], [-0.7, 0.02, 0.6], [-1.5, 0, 0.3]],
  lusail: [[-1.4, 0, -0.4], [-0.2, 0.04, -0.9], [1.2, 0.06, -0.4], [1.3, 0.04, 0.5], [0.1, 0.02, 0.9], [-1.1, 0, 0.5]],
  "abu dhabi": [[-1.5, 0, -0.3], [-0.3, 0.04, -0.9], [1.3, 0.04, -0.5], [1.5, 0.06, 0.4], [0.4, 0.04, 0.8], [-0.9, 0.02, 0.7], [-1.4, 0, 0.3]],
};

function getTrackKey(trackName: string): string {
  const lower = trackName.trim().toLowerCase();
  if (TRACK_WAYPOINTS[lower]) return lower;
  for (const key of Object.keys(TRACK_WAYPOINTS)) {
    if (lower.includes(key) || key.includes(lower)) return key;
  }
  return "bahrain";
}

interface CircuitMeshProps {
  trackName: string;
  accent: string;
  secondary: string;
}

function CircuitMesh({ trackName, accent, secondary }: CircuitMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const carRef = useRef<THREE.Mesh>(null);

  const curve = useMemo(() => {
    const key = getTrackKey(trackName);
    const pts = TRACK_WAYPOINTS[key].map(([x, y, z]) => new THREE.Vector3(x, y, z));
    return new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.5);
  }, [trackName]);

  const tubeGeom = useMemo(() => new THREE.TubeGeometry(curve, 120, 0.065, 14, true), [curve]);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.22;
    }
    if (carRef.current) {
      const t = (state.clock.elapsedTime * 0.14) % 1;
      const pos = curve.getPointAt(t);
      carRef.current.position.copy(pos);
    }
  });

  return (
    <group ref={groupRef} rotation={[0.42, 0.3, 0]}>
      <mesh geometry={tubeGeom}>
        <meshPhysicalMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={0.35}
          metalness={0.5}
          roughness={0.2}
          clearcoat={1}
        />
      </mesh>

      <mesh position={[0, -0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.65, 1.68, 64]} />
        <meshBasicMaterial color={secondary} transparent opacity={0.25} side={THREE.DoubleSide} />
      </mesh>

      <mesh ref={carRef}>
        <sphereGeometry args={[0.12, 20, 20]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={secondary}
          emissiveIntensity={1.6}
        />
      </mesh>
    </group>
  );
}

interface Circuit3DProps {
  trackName: string;
  className?: string;
}

export function Circuit3D({ trackName, className = "h-56 w-full" }: Circuit3DProps) {
  const { accent, secondary } = useTeamColors();

  return (
    <div className={className}>
      <ClientOnly
        fallback={
          <div className="flex h-full w-full items-center justify-center font-mono text-xs text-canvas-silver">
            LOADING 3D CIRCUIT...
          </div>
        }
      >
        {() => (
          <Canvas camera={{ position: [0, 2.2, 3.6], fov: 38 }} dpr={[1, 2]}>
            <ambientLight intensity={0.8} />
            <directionalLight position={[4, 6, 4]} intensity={2} />
            <pointLight position={[-3, 2, 3]} intensity={2} color={accent} />
            <CircuitMesh trackName={trackName} accent={accent} secondary={secondary} />
            <OrbitControls enableZoom={false} enablePan={false} />
          </Canvas>
        )}
      </ClientOnly>
    </div>
  );
}
