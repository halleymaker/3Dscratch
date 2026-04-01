import { useEffect, useRef } from 'react';
import { executionEngineV2 } from '@/core/runtime/executionEngineV2';
import { useStore } from '@/store/useStore';
import type { Sprite } from '@/types';
import { TransformControls } from '@react-three/drei';
import type { Mesh } from 'three';
import { Edges } from '@react-three/drei';
import { getPrefabById, prefabColliderForSprite, resolvePrefabId } from '@/core/assets/prefabs';
import { getMaterialPresetById } from '@/core/assets/materials';

function SpriteMesh({ sprite }: { sprite: Sprite }) {
  const id = sprite.id;
  const name = sprite.name;
  const meshRef = useRef<Mesh>(null);

  const selectedObject = useStore((s) => (s as unknown as { selectedObject?: { kind: string; id: string } | null }).selectedObject ?? null);
  const hoveredObject = useStore((s) => (s as unknown as { hoveredObject?: { kind: string; id: string } | null }).hoveredObject ?? null);
  const executionState = useStore((s) => s.executionState);
  const canEdit = executionState !== 'running' && executionState !== 'paused';
  const isSelected = selectedObject?.kind === "sprite" && selectedObject.id === sprite.id;
  const isHovered = hoveredObject?.kind === "sprite" && hoveredObject.id === sprite.id;
  const updateObject = useStore((s) => (s as unknown as { updateObject?: (ref: any, patch: any, opts?: any) => void }).updateObject);
  const beginHistory = useStore((s) => (s as unknown as { beginHistory?: (ref: any, label?: string) => void }).beginHistory);
  const commitHistory = useStore((s) => (s as unknown as { commitHistory?: (ref: any) => void }).commitHistory);
  const setHoveredObject = useStore((s) => (s as unknown as { setHoveredObject?: (ref: any) => void }).setHoveredObject);
  const transformMode = useStore((s) => (s as unknown as { transformMode?: "translate" | "rotate" | "scale" }).transformMode ?? "translate");
  const transformAxes = useStore((s) => (s as unknown as { transformAxes?: { x: boolean; y: boolean; z: boolean } }).transformAxes ?? { x: true, y: true, z: true });
  const snap = useStore((s) => (s as unknown as { snap?: { translate: number; rotateDeg: number; scale: number } }).snap ?? { translate: 0, rotateDeg: 0, scale: 0 });
  const lockYRef = useRef<number>(sprite.position.y);

  useEffect(() => {
    const getPos = () => {
      const s = useStore.getState().project.sprites.find((sp) => sp.id === id);
      return {
        x: s?.position.x ?? 0,
        y: s?.position.y ?? 0,
        z: s?.position.z ?? 0,
      };
    };
    const getRadius = () => {
      const s = useStore.getState().project.sprites.find((sp) => sp.id === id);
      return prefabColliderForSprite(s ?? sprite).radius ?? 0.85;
    };
    const getHalfExtents = () => {
      const s = useStore.getState().project.sprites.find((sp) => sp.id === id);
      return prefabColliderForSprite(s ?? sprite).halfExtents ?? { x: 0.5, y: 0.5, z: 0.5 };
    };

    executionEngineV2.registerObject(id, getPos, {
      getRadius,
      getHalfExtents,
      aliases: [name],
      physicsBodyType: sprite.physicsBodyType ?? (getPrefabById(resolvePrefabId(sprite))?.defaultPhysicsBodyType ?? "static"),
      mass: sprite.physics?.mass ?? getPrefabById(resolvePrefabId(sprite))?.defaultPhysics?.mass,
      friction: sprite.physics?.friction ?? getPrefabById(resolvePrefabId(sprite))?.defaultPhysics?.friction,
      bounciness: sprite.physics?.bounciness ?? getPrefabById(resolvePrefabId(sprite))?.defaultPhysics?.bounciness,
      trigger: sprite.physics?.trigger ?? getPrefabById(resolvePrefabId(sprite))?.defaultPhysics?.trigger,
    });
    return () => executionEngineV2.unregisterObject(id);
  }, [id, name]);

  if (!sprite.visible) return null;

  const meshNode = (
    <mesh
      ref={meshRef}
      renderOrder={sprite.renderOrder ?? 0}
      position={[sprite.position.x, sprite.position.y, sprite.position.z]}
      rotation={[
        (sprite.rotation.x * Math.PI) / 180,
        (sprite.rotation.y * Math.PI) / 180,
        (sprite.rotation.z * Math.PI) / 180,
      ]}
      scale={[sprite.scale.x, sprite.scale.y, sprite.scale.z]}
      castShadow
      receiveShadow
      onPointerDown={(e) => {
        e.stopPropagation();
        if (canEdit) (useStore.getState() as unknown as { setSelectedObject?: (r: any) => void }).setSelectedObject?.({ kind: "sprite", id: sprite.id });
        executionEngineV2.spriteClicked(sprite.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (canEdit) setHoveredObject?.({ kind: "sprite", id: sprite.id });
      }}
      onPointerOut={() => setHoveredObject?.(null)}
    >
      {(() => {
        const prefab = getPrefabById(resolvePrefabId(sprite));
        const geo = prefab?.geometry ?? (sprite.shape ?? "box");
        return geo === "sphere" ? (
          <sphereGeometry args={[0.5, 24, 16]} />
        ) : geo === "capsule" ? (
          <capsuleGeometry args={[0.35, 0.6, 8, 16]} />
        ) : (
          <boxGeometry args={[1, 1, 1]} />
        );
      })()}
      {(() => {
        const prefab = getPrefabById(resolvePrefabId(sprite));
        const preset = getMaterialPresetById(sprite.materialId ?? prefab?.defaultMaterialId ?? "mat.plastic");
        const params = preset?.params ?? {};
        return (
          <meshStandardMaterial
            color={sprite.color}
            metalness={params.metalness}
            roughness={params.roughness}
            transparent={params.transparent}
            opacity={params.opacity}
          />
        );
      })()}
      {isSelected ? <Edges scale={1.02} color="#22C55E" /> : isHovered ? <Edges scale={1.02} color="#FBBF24" /> : null}
    </mesh>
  );

  if (!canEdit || !isSelected) return meshNode;

  return (
    <TransformControls
      mode={transformMode}
      object={meshRef as any}
      enabled={true}
      showX={Boolean(transformAxes.x)}
      showY={transformMode === "translate" ? false : Boolean(transformAxes.y)}
      showZ={Boolean(transformAxes.z)}
      translationSnap={snap.translate > 0 ? snap.translate : undefined}
      rotationSnap={snap.rotateDeg > 0 ? (snap.rotateDeg * Math.PI) / 180 : undefined}
      scaleSnap={snap.scale > 0 ? snap.scale : undefined}
      onMouseDown={() => {
        lockYRef.current = sprite.position.y;
        beginHistory?.({ kind: "sprite", id: sprite.id }, `transform:${transformMode}`);
        executionEngineV2.setOrbitControlsDisabled(true);
      }}
      onMouseUp={() => {
        executionEngineV2.setOrbitControlsDisabled(false);
        const m = meshRef.current;
        if (!m) return;
        if (transformMode === "translate") {
          m.position.y = lockYRef.current;
        updateObject?.(
          { kind: "sprite", id: sprite.id },
          { position: { x: m.position.x, y: lockYRef.current, z: m.position.z } },
          { recordHistory: false, source: "editor" }
        );
          commitHistory?.({ kind: "sprite", id: sprite.id });
          return;
        }
        if (transformMode === "rotate") {
        updateObject?.({ kind: "sprite", id: sprite.id }, {
            rotation: {
              x: (m.rotation.x * 180) / Math.PI,
              y: (m.rotation.y * 180) / Math.PI,
              z: (m.rotation.z * 180) / Math.PI,
            },
        }, { recordHistory: false, source: "editor" });
          commitHistory?.({ kind: "sprite", id: sprite.id });
          return;
        }
        // scale
      updateObject?.(
        { kind: "sprite", id: sprite.id },
        { scale: { x: m.scale.x, y: m.scale.y, z: m.scale.z } },
        { recordHistory: false, source: "editor" }
      );
        commitHistory?.({ kind: "sprite", id: sprite.id });
      }}
      onObjectChange={() => {
        const m = meshRef.current;
        if (!m) return;
        if (transformMode === "translate") {
          m.position.y = lockYRef.current;
        updateObject?.(
          { kind: "sprite", id: sprite.id },
          { position: { x: m.position.x, y: lockYRef.current, z: m.position.z } },
          { recordHistory: false, source: "editor" }
        );
          return;
        }
        if (transformMode === "rotate") {
        updateObject?.({ kind: "sprite", id: sprite.id }, {
            rotation: {
              x: (m.rotation.x * 180) / Math.PI,
              y: (m.rotation.y * 180) / Math.PI,
              z: (m.rotation.z * 180) / Math.PI,
            },
        }, { recordHistory: false, source: "editor" });
          return;
        }
      updateObject?.(
        { kind: "sprite", id: sprite.id },
        { scale: { x: m.scale.x, y: m.scale.y, z: m.scale.z } },
        { recordHistory: false, source: "editor" }
      );
      }}
    >
      {meshNode}
    </TransformControls>
  );
}

export function ProjectSprites() {
  const sprites = useStore((s) => s.project.sprites);
  return (
    <>
      {sprites.map((sprite) => (
        <SpriteMesh key={sprite.id} sprite={sprite} />
      ))}
    </>
  );
}

