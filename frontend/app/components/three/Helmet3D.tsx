import { Environment, Lightformer, OrbitControls, Text } from "@react-three/drei";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useRef, useState } from "react";
import type * as THREE from "three";
import {
  Box3,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  Matrix3,
  Matrix4,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  Raycaster,
  SRGBColorSpace,
  Vector3,
} from "three";
import { useGLTF } from "@react-three/drei";
import { ClientOnly } from "~/components/ClientOnly";
import type { HelmetConfig } from "~/lib/api";
import { useTeamColors } from "~/lib/useTeamColors";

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
  driverTextColor: string;
  driverTextStyle: NonNullable<HelmetConfig["driverTextStyle"]>;
  activeStickerId: string | null;
  onStickerPlace?: (id: string, placement: StickerPlacement) => void;
}

function createBackLabelGeometry(shell: THREE.Mesh, parent: THREE.Group) {
  const columns = 32;
  const rows = 16;
  const width = 0.92;
  const height = 0.5;
  const centerY = 0.12;
  const gridWidth = columns + 1;
  const points = new Float32Array(gridWidth * (rows + 1) * 3);
  const uvs = new Float32Array(gridWidth * (rows + 1) * 2);
  const hitGrid = new Uint8Array(gridWidth * (rows + 1));
  const indices: number[] = [];
  const raycaster = new Raycaster();

  parent.updateMatrixWorld(true);
  shell.updateMatrixWorld(true);
  const parentInverse = new Matrix4().copy(parent.matrixWorld).invert();
  const rayDirection = new Vector3(0, 0, -1).transformDirection(parent.matrixWorld);

  for (let row = 0; row <= rows; row += 1) {
    const v = row / rows;
    const y = centerY - height / 2 + v * height;
    for (let column = 0; column <= columns; column += 1) {
      const u = column / columns;
      const index = row * gridWidth + column;
      const origin = new Vector3(-width / 2 + u * width, y, 2.5).applyMatrix4(
        parent.matrixWorld
      );
      raycaster.set(origin, rayDirection);
      const hit = raycaster.intersectObject(shell, false)[0];
      uvs[index * 2] = u;
      uvs[index * 2 + 1] = v;
      if (!hit?.face) continue;

      const worldNormal = hit.face.normal
        .clone()
        .applyMatrix3(new Matrix3().getNormalMatrix(hit.object.matrixWorld))
        .normalize();
      const localNormal = worldNormal.clone().transformDirection(parentInverse).normalize();
      const localPoint = hit.point
        .clone()
        .applyMatrix4(parentInverse)
        .addScaledVector(localNormal, 0.002);
      points.set([localPoint.x, localPoint.y, localPoint.z], index * 3);
      hitGrid[index] = 1;
    }
  }

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const bottomLeft = row * gridWidth + column;
      const bottomRight = bottomLeft + 1;
      const topLeft = bottomLeft + gridWidth;
      const topRight = topLeft + 1;
      if (
        !hitGrid[bottomLeft] ||
        !hitGrid[bottomRight] ||
        !hitGrid[topLeft] ||
        !hitGrid[topRight]
      ) {
        continue;
      }
      indices.push(bottomLeft, bottomRight, topLeft, bottomRight, topRight, topLeft);
    }
  }

  if (indices.length === 0) {
    throw new Error("Could not project the helmet name and number onto the rear shell");
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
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
  driverTextColor,
  driverTextStyle,
  activeStickerId,
  onStickerPlace,
}: HelmetSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const raycaster = useMemo(() => new Raycaster(), []);
  const [previewPlacement, setPreviewPlacement] = useState<StickerPlacement | null>(null);
  const [backLabelGeometry, setBackLabelGeometry] = useState<BufferGeometry | null>(null);
  const { scene } = useGLTF("/models/helmet.glb");
  const fontSpec = HELMET_FONTS.find((font) => font.id === fontStyle) || HELMET_FONTS[0];

  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((object) => {
      if (!(object as THREE.Mesh).isMesh) return;
      const mesh = object as THREE.Mesh;
      const sources = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const materials = sources.map((source) => {
        const material = source.clone();
        if (!(material instanceof MeshStandardMaterial)) {
          throw new Error(`Unsupported helmet material: ${source.name}`);
        }
        return material;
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
  }, [scene]);

  useLayoutEffect(() => {
    model.traverse((object) => {
      if (!(object as THREE.Mesh).isMesh) return;
      const mesh = object as THREE.Mesh;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const meshName = mesh.name.toLowerCase();
      const isVisor = meshName.includes("glass");
      const isAccent = meshName.includes("component");
      const isInterior = meshName.includes("inside");

      for (const material of materials) {
        if (!(material instanceof MeshStandardMaterial)) {
          throw new Error(`Unsupported helmet material: ${material.name}`);
        }
        material.color.set(
          isVisor
            ? visorColor
            : isAccent
            ? highlightColor
            : isInterior
            ? "#202329"
            : baseColor
        );
        material.metalness = isVisor
          ? 0.92
          : isInterior
          ? 0.05
          : Math.max(material.metalness, 0.2);
        material.roughness = isVisor
          ? 0.1
          : isInterior
          ? Math.max(material.roughness, 0.68)
          : Math.min(material.roughness, 0.3);
        material.envMapIntensity = isVisor ? 2 : 1.25;
        if (material instanceof MeshPhysicalMaterial) {
          material.clearcoat = isInterior ? 0.05 : 1;
          material.clearcoatRoughness = isVisor ? 0.04 : isInterior ? 0.3 : 0.12;
        }
      }
    });
  }, [model, baseColor, highlightColor, visorColor]);

  useLayoutEffect(() => {
    const parent = groupRef.current;
    if (!parent) return;

    let shell: THREE.Mesh | undefined;
    model.traverse((object) => {
      if (
        !shell &&
        (object as THREE.Mesh).isMesh &&
        object.name.toLowerCase().includes("main")
      ) {
        shell = object as THREE.Mesh;
      }
    });
    if (!shell) throw new Error("Helmet rear shell mesh was not found");

    const geometry = createBackLabelGeometry(shell, parent);
    setBackLabelGeometry(geometry);
    return () => geometry.dispose();
  }, [model]);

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
  const labelCanvas = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    return canvas;
  }, []);
  const labelTexture = useMemo(() => {
    const texture = new CanvasTexture(labelCanvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, [labelCanvas]);

  useLayoutEffect(() => {
    const context = labelCanvas.getContext("2d");
    if (!context) throw new Error("Could not create the helmet text canvas");

    context.clearRect(0, 0, labelCanvas.width, labelCanvas.height);
    const family =
      fontStyle === "mono"
        ? "monospace"
        : fontStyle === "serif"
        ? "Georgia, serif"
        : fontStyle === "condensed"
        ? "Impact, 'Arial Narrow', sans-serif"
        : fontStyle === "sans"
        ? "Arial, sans-serif"
        : "'Arial Black', system-ui, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";

    if (driverTextStyle === "badge") {
      context.strokeStyle = highlightColor;
      context.lineWidth = 16;
      context.strokeRect(320, 45, 384, 220);
    }

    const drawText = (text: string, y: number, size: number) => {
      context.font = `${fontSpec.fontWeight} ${size}px ${family}`;
      context.fillStyle = driverTextColor;
      const characters = Array.from(text);
      const widths = characters.map((character) => context.measureText(character).width);
      const tracking = size * fontSpec.letterSpacing;
      const textWidth = Math.max(
        1,
        widths.reduce((sum, width) => sum + width, 0) + tracking * (characters.length - 1)
      );
      const fitScale = Math.min(1, 900 / textWidth);
      context.save();
      context.translate(labelCanvas.width / 2, y);
      context.scale(fitScale, 1);
      let cursor = -textWidth / 2;

      characters.forEach((character, index) => {
        const width = widths[index];
        const characterX = cursor + width / 2;
        if (driverTextStyle === "outline") {
          context.strokeStyle = highlightColor;
          context.lineWidth = Math.max(8, size * 0.08);
          context.strokeText(character, characterX, 0);
        }
        context.fillText(character, characterX, 0);
        cursor += width + tracking;
      });
      context.restore();
    };

    drawText(numberText, 160, 180);
    drawText(labelText, 365, 82);
    labelTexture.needsUpdate = true;
  }, [
    driverTextColor,
    driverTextStyle,
    fontSpec.fontWeight,
    fontStyle,
    highlightColor,
    labelCanvas,
    labelTexture,
    labelText,
    numberText,
  ]);

  useLayoutEffect(() => () => labelTexture.dispose(), [labelTexture]);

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
        <sphereGeometry args={[1.8, 24, 24]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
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

      {backLabelGeometry && (
        <mesh geometry={backLabelGeometry} renderOrder={2}>
          <meshBasicMaterial
            map={labelTexture}
            transparent
            alphaTest={0.02}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-1}
            side={DoubleSide}
            toneMapped={false}
          />
        </mesh>
      )}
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

  const baseColor = config?.baseColor || "#ffffff";
  const visorColor = config?.visorColor || accent;
  const highlightColor = config?.highlightColor || accent;
  const stickers = config?.stickers || [];
  const driverName = config?.driverName || "CORSA";
  const driverNumber = config?.driverNumber || "04";
  const fontStyle = config?.fontStyle || "display";
  const driverTextColor = config?.driverTextColor || "#16171a";
  const driverTextStyle = config?.driverTextStyle || "plain";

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
                driverTextColor={driverTextColor}
                driverTextStyle={driverTextStyle}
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
