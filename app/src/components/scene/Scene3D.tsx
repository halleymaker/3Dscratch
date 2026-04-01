import { useEffect, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { SCENE_CONFIG } from '@/core/engine/sceneConfig';
import { GridFloor } from './GridFloor';
import { Lighting } from './Lighting';
import { Player } from './Player';
import { ProjectSprites } from './ProjectSprites';
import { CameraController } from './CameraController';
import { PhysicsLoop } from './PhysicsLoop';
import { ParticlesLayer } from './ParticlesLayer';
import { SceneRaycastBridge } from './SceneRaycastBridge';
import { useStore } from '@/store/useStore';
import { PREFABS, getPrefabById } from '@/core/assets/prefabs';

export function Scene3D() {
  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      // 允许 drop（否则 drop 事件不会触发）
      e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      const prefabId = e.dataTransfer?.getData("application/x-edu3d-prefab") ?? "";
      const id = String(prefabId ?? "").trim();
      if (!id) return;
      const state = useStore.getState() as any;
      const canEdit = state.executionState !== "running" && state.executionState !== "paused";
      if (!canEdit) return;
      const hit = state.raycastToGround?.(e.clientX, e.clientY);
      const p = hit ?? { x: 0, y: 0, z: 0 };
      const prefab = getPrefabById(id) ?? PREFABS[0];
      const spriteId = `sprite-${Date.now()}`;
      const n = state.project?.sprites?.length ? state.project.sprites.length + 1 : 1;
      state.addProjectSprite?.({
        id: spriteId,
        name: `角色${n}`,
        position: { x: p.x, y: 0.5, z: p.z },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
        prefabId: id,
        physicsBodyType: prefab.defaultPhysicsBodyType,
        materialId: prefab.defaultMaterialId,
        physics: prefab.defaultPhysics,
        color: prefab.defaultColor,
        visible: true,
        renderOrder: 0,
      });
      state.recordPrefabRecent?.(id);
      state.setSelectedObject?.({ kind: "sprite", id: spriteId });
    };
    window.addEventListener("dragover", onDragOver, true);
    window.addEventListener("drop", onDrop, true);
    return () => {
      window.removeEventListener("dragover", onDragOver, true);
      window.removeEventListener("drop", onDrop, true);
    };
  }, []);

  const cameraProps = useMemo(
    () => ({
      position: SCENE_CONFIG.cameraPosition,
      fov: 50,
    }),
    []
  );
  const glProps = useMemo(
    () => ({
      antialias: true,
      alpha: false,
    }),
    []
  );
  const canvasStyle = useMemo(
    () => ({
      background: SCENE_CONFIG.backgroundColor,
    }),
    []
  );
  return (
    <div
      className="w-full h-full bg-slate-900"
      data-testid="scene-dropzone"
      onDragOver={(e) => {
        e.preventDefault();
      }}
      onDrop={(e) => {
        e.preventDefault();
        const prefabId = e.dataTransfer.getData("application/x-edu3d-prefab");
        const id = String(prefabId ?? "").trim();
        if (!id) return;
        const state = useStore.getState() as any;
        const canEdit = state.executionState !== "running" && state.executionState !== "paused";
        if (!canEdit) return;
        const hit = state.raycastToGround?.(e.clientX, e.clientY);
        const p = hit ?? { x: 0, y: 0, z: 0 };
        const prefab = getPrefabById(id) ?? PREFABS[0];
        const spriteId = `sprite-${Date.now()}`;
        const n = state.project?.sprites?.length ? state.project.sprites.length + 1 : 1;
        state.addProjectSprite?.({
          id: spriteId,
          name: `角色${n}`,
          position: { x: p.x, y: 0.5, z: p.z },
          rotation: { x: 0, y: 0, z: 0 },
          scale: { x: 1, y: 1, z: 1 },
          prefabId: id,
          physicsBodyType: prefab.defaultPhysicsBodyType,
          materialId: prefab.defaultMaterialId,
          physics: prefab.defaultPhysics,
          color: prefab.defaultColor,
          visible: true,
          renderOrder: 0,
        });
        state.recordPrefabRecent?.(id);
        state.setSelectedObject?.({ kind: "sprite", id: spriteId });
      }}
    >
      <Canvas
        shadows
        camera={cameraProps}
        gl={glProps}
        style={canvasStyle}
      >
        <SceneRaycastBridge />
        {/* 光照系统 */}
        <Lighting />
        
        {/* 网格地面 */}
        <GridFloor />
        
        {/* 可控制角色 */}
        <Player />
        
        {/* 项目精灵（目标/障碍等） */}
        <ProjectSprites />
        
        {/* 相机控制器 */}
        <CameraController />

        {/* 粒子层（统一渲染与清理） */}
        <ParticlesLayer />

        {/* 物理更新循环（cannon-es） */}
        <PhysicsLoop />
      </Canvas>
    </div>
  );
}
