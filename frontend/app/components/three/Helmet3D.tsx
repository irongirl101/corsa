import { Environment, Lightformer, OrbitControls, Text } from "@react-three/drei";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { Suspense, useMemo, useRef, useState } from "react";
import type * as THREE from "three";
import {
  Box3,
  BufferGeometry,
  Float32BufferAttribute,
  Matrix3,
  Matrix4,
  MeshPhysicalMaterial,
  Quaternion,
  Raycaster,
  Vector3,
} from "three";
import { useGLTF } from "@react-three/drei";
import { ClientOnly } from "~/components/ClientOnly";
import type { HelmetConfig } from "~/lib/api";
import { useTeamColors } from "~/lib/useTeamColors";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

export const HELMET_STICKERS = [
  { id: "bolt", label: "⚡ Bolt", mark: "⚡" },
  { id: "star", label: "★ Star", mark: "★" },
  { id: "crown", label: "♛ P1 Crown", mark: "P1" },
  { id: "target", label: "◎ Apex", mark: "◎" },
  { id: "checkered", label: "🏁 Checkered", mark: "▦" },
] as const;

export const HELMET_FONTS: Array<{
  id: NonNullable<HelmetConfig["fontStyle"]>;
  label: string;
  fontWeight: number | string;
  letterSpacing: number;
}> = [
  { id: "display", label: "Corsa Bold", fontWeight: 800, letterSpacing: 0.04 },
  { id: "mono", label: "Telemetry Mono", fontWeight: 700, letterSpacing: 0.08 },
  { id: "condensed", label: "Racing Condensed", fontWeight: 900, letterSpacing: -0.02 },
  { id: "sans", label: "Clean Sans", fontWeight: 600, letterSpacing: 0.02 },
  { id: "serif", label: "Heritage Serif", fontWeight: 700, letterSpacing: 0.03 },
];

type StickerPlacement = NonNullable<HelmetConfig["stickerPositions"]>[string];

interface HelmetSceneProps {
  baseColor: string;
  visorColor: string;
  highlightColor: string;
  stickers: string[];
  stickerPositions: HelmetConfig["stickerPositions"];
  driverName: string;
  driverNumber: string;
  fontStyle: NonNullable<HelmetConfig["fontStyle"]>;
  activeStickerId: string | null;
  onStickerPlace?: (id: string, placement: StickerPlacement) => void;
}

function HelmetModel({
  baseColor,
  highlightColor,
  visorColor,
  stickers,
  stickerPositions,
  driverName,
  driverNumber,
  fontStyle,
  activeStickerId,
  onStickerPlace,
}: HelmetSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const raycaster = useMemo(() => new Raycaster(), []);
  const [previewPlacement, setPreviewPlacement] = useState<StickerPlacement | null>(null);
  const { scene } = useGLTF("/models/helmet.glb");
  const fontSpec = HELMET_FONTS.find((font) => font.id === fontStyle) || HELMET_FONTS[0];
  const visorGeometry = useMemo(() => {
    const columns = 48;
    const rows = 18;
    const positions: number[] = [];
    const indices: number[] = [];

    for (let row = 0; row <= rows; row += 1) {
      const v = row / rows;
      const taperedWidth = 0.8 + Math.sin(Math.PI * v) * 0.2;
      for (let column = 0; column <= columns; column += 1) {
        const u = column / columns;
        const x = (u - 0.5) * 1.56 * taperedWidth;
        const y = (v - 0.5) * 0.76;
        const z = 0.19 * (1 - (2 * u - 1) ** 2);
        positions.push(x, y, z);
      }
    }

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const lowerLeft = row * (columns + 1) + column;
        const lowerRight = lowerLeft + 1;
        const upperLeft = lowerLeft + columns + 1;
        const upperRight = upperLeft + 1;
        indices.push(lowerLeft, lowerRight, upperRight, lowerLeft, upperRight, upperLeft);
      }
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }, []);

  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.rotation.y = -Math.PI / 2;
    clone.traverse((object) => {
      if (!(object as THREE.Mesh).isMesh) return;
      const mesh = object as THREE.Mesh;
      const smoothGeometry = mesh.geometry.clone();
      for (const attribute of Object.keys(smoothGeometry.attributes)) {
        if (attribute !== "position") smoothGeometry.deleteAttribute(attribute);
      }
      mesh.geometry = mergeVertices(smoothGeometry, 0.00001);
      mesh.geometry.computeVertexNormals();
      const sources = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const materials = sources.map((source) => {
        const isAccent = source.name.toLowerCase().includes("redpaint");
        return new MeshPhysicalMaterial({
          color: isAccent ? highlightColor : baseColor,
          metalness: isAccent ? 0.38 : 0.28,
          roughness: isAccent ? 0.2 : 0.24,
          clearcoat: 1,
          clearcoatRoughness: 0.12,
          envMapIntensity: 1.25,
          flatShading: false,
        });
      });
      mesh.material = Array.isArray(mesh.material) ? materials : materials[0];
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });

    const bounds = new Box3().setFromObject(clone);
    const center = bounds.getCenter(new Vector3());
    const size = bounds.getSize(new Vector3());
    const scale = 2.35 / Math.max(size.x, size.y, size.z);
    clone.position.copy(center).multiplyScalar(-scale);
    clone.scale.setScalar(scale);
    clone.updateMatrixWorld(true);
    return clone;
  }, [scene, baseColor, highlightColor]);

  const findPlacement = (ray: THREE.Ray): StickerPlacement | null => {
    if (!groupRef.current) return null;
    raycaster.set(ray.origin, ray.direction);
    const hits = raycaster.intersectObject(model, true);
    const hit = hits[0];
    if (!hit?.face) return null;

    const worldNormal = hit.face.normal
      .clone()
      .applyMatrix3(new Matrix3().getNormalMatrix(hit.object.matrixWorld))
      .normalize();
    if (worldNormal.dot(ray.direction) > 0) worldNormal.negate();

    const parentMatrix = new Matrix4().copy(groupRef.current.matrixWorld).invert();
    const localNormal = worldNormal
      .clone()
      .transformDirection(parentMatrix)
      .normalize();
    const localPoint = groupRef.current.worldToLocal(hit.point.clone());
    localPoint.addScaledVector(localNormal, 0.008);

    return {
      position: [localPoint.x, localPoint.y, localPoint.z],
      normal: [localNormal.x, localNormal.y, localNormal.z],
    };
  };

  const updatePreview = (event: ThreeEvent<PointerEvent>) => {
    if (!activeStickerId) return;
    setPreviewPlacement(findPlacement(event.ray));
  };

  const placeActiveSticker = (event: ThreeEvent<PointerEvent>) => {
    if (!activeStickerId || !onStickerPlace) return;
    event.stopPropagation();
    const placement = findPlacement(event.ray);
    if (placement) onStickerPlace(activeStickerId, placement);
  };

  const labelText = (driverName || "CORSA").toUpperCase().slice(0, 12);
  const numberText = (driverNumber || "04").toUpperCase().slice(0, 3);
  const displayedStickers = stickers
    .map((id) => ({
      id,
      placement: stickerPositions?.[id],
      mark: HELMET_STICKERS.find((sticker) => sticker.id === id)?.mark || id.slice(0, 2),
    }))
    .filter((sticker) => sticker.placement);
  const previewSticker =
    activeStickerId && previewPlacement
      ? {
          id: activeStickerId,
          placement: previewPlacement,
          mark: HELMET_STICKERS.find((sticker) => sticker.id === activeStickerId)?.mark || "",
        }
      : null;

  return (
    <group ref={groupRef} rotation={[0.04, -0.42, 0]}>
      <primitive object={model} />

      <mesh
        onPointerMove={updatePreview}
        onPointerDown={placeActiveSticker}
        onPointerOut={() => setPreviewPlacement(null)}
        onPointerMissed={() => setPreviewPlacement(null)}
      >
        <sphereGeometry args={[1.5, 24, 24]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* A curved, mirrored lens and rubber seal add the visor absent from the source mesh. */}
      <mesh position={[0, -0.13, 0.97]} scale={[1.045, 1.08, 1]}>
        <primitive object={visorGeometry} attach="geometry" />
        <meshPhysicalMaterial
          color="#080b12"
          metalness={0.3}
          roughness={0.3}
          clearcoat={1}
          side={2}
        />
      </mesh>
      <mesh position={[0, -0.13, 1]} renderOrder={1}>
        <primitive object={visorGeometry} attach="geometry" />
        <meshPhysicalMaterial
          color={visorColor}
          metalness={0.88}
          roughness={0.13}
          clearcoat={1}
          clearcoatRoughness={0.04}
          envMapIntensity={2}
          side={2}
          depthWrite={false}
        />
      </mesh>

      <mesh position={[-0.83, -0.13, 1.05]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.075, 0.075, 0.055, 24]} />
        <meshPhysicalMaterial color="#aeb5bf" metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh position={[0.83, -0.13, 1.05]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.075, 0.075, 0.055, 24]} />
        <meshPhysicalMaterial color="#aeb5bf" metalness={0.9} roughness={0.18} />
      </mesh>

      {displayedStickers.map(({ id, placement, mark }) => (
        <Sticker key={id} placement={placement!} mark={mark} color={highlightColor} />
      ))}
      {previewSticker && (
        <Sticker
          placement={previewSticker.placement}
          mark={previewSticker.mark}
          color={highlightColor}
          preview
        />
      )}

      <group position={[1.04, 0.12, 0.02]} rotation={[0, Math.PI / 2, 0]}>
        <Text
          position={[0, 0.1, 0]}
          fontSize={0.22}
          color={highlightColor}
          fontWeight={fontSpec.fontWeight}
          letterSpacing={fontSpec.letterSpacing}
          anchorX="center"
          anchorY="middle"
        >
          {numberText}
        </Text>
        <Text
          position={[0, -0.13, 0]}
          fontSize={0.1}
          color="#ffffff"
          fontWeight={fontSpec.fontWeight}
          letterSpacing={fontSpec.letterSpacing}
          anchorX="center"
          anchorY="middle"
        >
          {labelText}
        </Text>
      </group>

      <group position={[-1.04, 0.12, 0.02]} rotation={[0, -Math.PI / 2, 0]}>
        <Text
          position={[0, 0.1, 0]}
          fontSize={0.22}
          color={highlightColor}
          fontWeight={fontSpec.fontWeight}
          letterSpacing={fontSpec.letterSpacing}
          anchorX="center"
          anchorY="middle"
        >
          {numberText}
        </Text>
        <Text
          position={[0, -0.13, 0]}
          fontSize={0.1}
          color="#ffffff"
          fontWeight={fontSpec.fontWeight}
          letterSpacing={fontSpec.letterSpacing}
          anchorX="center"
          anchorY="middle"
        >
          {labelText}
        </Text>
      </group>
    </group>
  );
}

function Sticker({
  placement,
  mark,
  color,
  preview = false,
}: {
  placement: StickerPlacement;
  mark: string;
  color: string;
  preview?: boolean;
}) {
  const quaternion = useMemo(
    () =>
      new Quaternion().setFromUnitVectors(
        new Vector3(0, 0, 1),
        new Vector3(...placement.normal).normalize()
      ),
    [placement.normal]
  );

  return (
    <group position={placement.position} quaternion={quaternion}>
      <mesh>
        <circleGeometry args={[0.13, 32]} />
        <meshStandardMaterial
          color={preview ? "#ffffff" : color}
          transparent={preview}
          opacity={preview ? 0.55 : 1}
          side={2}
          roughness={0.36}
        />
      </mesh>
      <Text
        position={[0, 0, 0.012]}
        fontSize={0.14}
        color="#111112"
        anchorX="center"
        anchorY="middle"
      >
        {mark}
      </Text>
    </group>
  );
}

interface Helmet3DProps {
  className?: string;
  overrideAccent?: string | null;
  interactive?: boolean;
  config?: HelmetConfig;
  activeStickerId?: string | null;
  onStickerPlace?: (id: string, placement: StickerPlacement) => void;
}

export function Helmet3D({
  className = "h-72 w-full",
  overrideAccent = null,
  interactive = true,
  config,
  activeStickerId = null,
  onStickerPlace,
}: Helmet3DProps) {
  const { accent } = useTeamColors(overrideAccent);

  const baseColor = config?.baseColor || "#16171a";
  const visorColor = config?.visorColor || accent;
  const highlightColor = config?.highlightColor || accent;
  const stickers = config?.stickers || [];
  const driverName = config?.driverName || "CORSA";
  const driverNumber = config?.driverNumber || "04";
  const fontStyle = config?.fontStyle || "display";

  return (
    <div className={className} style={{ cursor: activeStickerId ? "crosshair" : undefined }}>
      <ClientOnly
        fallback={
          <div className="flex h-full w-full items-center justify-center font-mono text-xs text-canvas-silver">
            LOADING 3D HELMET...
          </div>
        }
      >
        {() => (
          <Canvas
            camera={{ position: [0, 0.2, 4.1], fov: 38 }}
            dpr={[1, 2]}
            shadows
          >
            <color attach="background" args={["#111318"]} />
            <ambientLight intensity={0.48} />
            <directionalLight position={[4, 6, 5]} intensity={2.4} color="#ffffff" castShadow />
            <directionalLight position={[-4, 1, 3]} intensity={1.4} color={highlightColor} />
            <Suspense fallback={null}>
              <Environment resolution={128}>
                <Lightformer
                  form="rect"
                  intensity={3}
                  position={[0, 4, 2]}
                  scale={[5, 2, 1]}
                />
                <Lightformer
                  form="rect"
                  intensity={2}
                  position={[-4, 1, 1]}
                  scale={[2, 5, 1]}
                />
                <Lightformer
                  form="rect"
                  intensity={2}
                  position={[4, 1, -2]}
                  scale={[2, 5, 1]}
                />
              </Environment>
              <HelmetModel
                baseColor={baseColor}
                visorColor={visorColor}
                highlightColor={highlightColor}
                stickers={stickers}
                stickerPositions={config?.stickerPositions}
                driverName={driverName}
                driverNumber={driverNumber}
                fontStyle={fontStyle}
                activeStickerId={activeStickerId}
                onStickerPlace={onStickerPlace}
              />
            </Suspense>
            {interactive && (
              <OrbitControls
                enabled={!activeStickerId}
                enableZoom={false}
                enablePan={false}
                minPolarAngle={Math.PI / 4}
                maxPolarAngle={Math.PI / 1.65}
              />
            )}
          </Canvas>
        )}
      </ClientOnly>
    </div>
  );
}
