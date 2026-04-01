import { useRef, useEffect } from 'react';
import { Mesh, Vector3, Euler, Color } from 'three';
import { useFrame } from '@react-three/fiber';
import { Edges, Html, TransformControls } from '@react-three/drei';
import { useStore } from '@/store/useStore';
import { PLAYER_CONFIG } from '@/core/engine/sceneConfig';
import { executionEngineV2 } from '@/core/runtime/executionEngineV2';

export function Player() {
  const meshRef = useRef<Mesh>(null);
  const targetPosition = useRef(new Vector3(...PLAYER_CONFIG.defaultPosition));
  const targetRotation = useRef(new Euler(0, 0, 0));
  const jumpStartTime = useRef<number | null>(null);
  const jumpStartY = useRef(0);
  
  const player = useStore((state) => state.player);
  const playerBubble = useStore((state) => state.playerBubble);
  const clearPlayerBubble = useStore((state) => state.clearPlayerBubble);
  const effects = useStore((state) => state.effects);
  const isMoving = useStore((state) => state.isMoving);
  const isJumping = useStore((state) => state.isJumping);
  const setIsMoving = useStore((state) => state.setIsMoving);
  const setIsJumping = useStore((state) => state.setIsJumping);
  const executionState = useStore((s) => s.executionState);
  const canEdit = executionState !== "running" && executionState !== "paused";
  const selectedObject = useStore((s) => (s as unknown as { selectedObject?: { kind: string; id: string } | null }).selectedObject ?? null);
  const hoveredObject = useStore((s) => (s as unknown as { hoveredObject?: { kind: string; id: string } | null }).hoveredObject ?? null);
  const isSelected = selectedObject?.kind === "player";
  const isHovered = hoveredObject?.kind === "player";
  const transformMode = useStore(
    (s) => (s as unknown as { transformMode?: "translate" | "rotate" | "scale" }).transformMode ?? "translate"
  );
  const transformAxes = useStore((s) => (s as unknown as { transformAxes?: { x: boolean; y: boolean; z: boolean } }).transformAxes ?? { x: true, y: true, z: true });
  const snap = useStore((s) => (s as unknown as { snap?: { translate: number; rotateDeg: number; scale: number } }).snap ?? { translate: 0, rotateDeg: 0, scale: 0 });
  const lockYRef = useRef<number>(player.position.y);
  const updateObject = useStore((s) => (s as unknown as { updateObject?: (ref: any, patch: any, opts?: any) => void }).updateObject);
  const beginHistory = useStore((s) => (s as unknown as { beginHistory?: (ref: any, label?: string) => void }).beginHistory);
  const commitHistory = useStore((s) => (s as unknown as { commitHistory?: (ref: any) => void }).commitHistory);
  const setHoveredObject = useStore((s) => (s as unknown as { setHoveredObject?: (ref: any) => void }).setHoveredObject);

  // 注册到执行引擎：用于距离/碰撞等空间事件
  useEffect(() => {
    const getPos = () => ({
      x: useStore.getState().player.position.x,
      y: useStore.getState().player.position.y,
      z: useStore.getState().player.position.z,
    });
    const getRadius = () => {
      const s = useStore.getState().player.scale;
      const maxScale = Math.max(s.x, s.y, s.z);
      // 立方体包围球半径：sqrt(3)/2 ≈ 0.866，乘以缩放
      return 0.866 * maxScale;
    };
    const getHalfExtents = () => {
      const s = useStore.getState().player.scale;
      return { x: 0.5 * s.x, y: 0.5 * s.y, z: 0.5 * s.z };
    };
    // 注册固定名称，供事件帽子通过文本引用
    executionEngineV2.registerObject('角色1', getPos, { getRadius, getHalfExtents });
    executionEngineV2.registerObject('player', getPos, { getRadius, getHalfExtents });

    return () => {
      executionEngineV2.unregisterObject('角色1');
      executionEngineV2.unregisterObject('player');
    };
  }, []);
  
  // 同步目标位置和旋转
  useEffect(() => {
    targetPosition.current.set(
      player.position.x,
      player.position.y,
      player.position.z
    );
    targetRotation.current.set(
      (player.rotation.x * Math.PI) / 180,
      (player.rotation.y * Math.PI) / 180,
      (player.rotation.z * Math.PI) / 180
    );
  }, [player.position, player.rotation]);
  
  // 动画更新
  useFrame((state, delta) => {
    const bubble = useStore.getState().playerBubble;
    if (bubble && performance.now() >= bubble.hideAt) {
      clearPlayerBubble();
    }

    if (!meshRef.current) return;
    
    const mesh = meshRef.current;
    const lerpFactor = 1 - Math.pow(0.001, delta);
    
    // 位置插值
    const currentPos = mesh.position;
    const isPositionReached = currentPos.distanceTo(targetPosition.current) < 0.01;
    
    if (!isPositionReached) {
      mesh.position.lerp(targetPosition.current, lerpFactor);
    } else if (isMoving && !isJumping) {
      setIsMoving(false);
    }
    
    // 旋转插值
    mesh.rotation.x = mesh.rotation.x + (targetRotation.current.x - mesh.rotation.x) * lerpFactor;
    mesh.rotation.y = mesh.rotation.y + (targetRotation.current.y - mesh.rotation.y) * lerpFactor;
    mesh.rotation.z = mesh.rotation.z + (targetRotation.current.z - mesh.rotation.z) * lerpFactor;
    
    // 跳跃动画
    if (isJumping) {
      if (jumpStartTime.current === null) {
        jumpStartTime.current = state.clock.elapsedTime;
        jumpStartY.current = mesh.position.y;
      }
      
      const elapsed = state.clock.elapsedTime - jumpStartTime.current;
      const jumpDuration = PLAYER_CONFIG.jumpDuration / 1000;
      const progress = Math.min(elapsed / jumpDuration, 1);
      
      // 抛物线跳跃
      const jumpHeight = PLAYER_CONFIG.jumpHeight;
      const jumpOffset = Math.sin(progress * Math.PI) * jumpHeight;
      mesh.position.y = jumpStartY.current + jumpOffset;
      
      if (progress >= 1) {
        setIsJumping(false);
        jumpStartTime.current = null;
        mesh.position.y = targetPosition.current.y;
      }
    }
  });
  
  if (!player.visible) return null;

  const base = new Color(player.color);
  const hsl = { h: 0, s: 0, l: 0 };
  base.getHSL(hsl);
  // hue: 0-100 映射到 0-1
  const hueShift = (effects.hue % 100) / 100;
  const brightness = (effects.brightness - 50) / 100; // -0.5~0.5
  const ghost = Math.min(1, Math.max(0, effects.ghost / 100)); // 0~1
  const out = new Color().setHSL((hsl.h + hueShift) % 1, hsl.s, Math.min(1, Math.max(0, hsl.l + brightness)));
  const opacity = 1 - ghost;
  
  return (
    <group>
      {/* 角色主体 */}
      {canEdit && isSelected ? (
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
            lockYRef.current = player.position.y;
            beginHistory?.({ kind: "player", id: "player" }, `transform:${transformMode}`);
            executionEngineV2.setOrbitControlsDisabled(true);
          }}
          onMouseUp={() => {
            executionEngineV2.setOrbitControlsDisabled(false);
            const m = meshRef.current;
            if (!m) return;
            if (transformMode === "translate") {
              m.position.y = lockYRef.current;
              updateObject?.(
                { kind: "player", id: "player" },
                { position: { x: m.position.x, y: lockYRef.current, z: m.position.z } },
                { recordHistory: false, source: "editor" }
              );
              commitHistory?.({ kind: "player", id: "player" });
              return;
            }
            if (transformMode === "rotate") {
              updateObject?.({ kind: "player", id: "player" }, {
                rotation: {
                  x: (m.rotation.x * 180) / Math.PI,
                  y: (m.rotation.y * 180) / Math.PI,
                  z: (m.rotation.z * 180) / Math.PI,
                },
              }, { recordHistory: false, source: "editor" });
              commitHistory?.({ kind: "player", id: "player" });
              return;
            }
            updateObject?.(
              { kind: "player", id: "player" },
              { scale: { x: m.scale.x, y: m.scale.y, z: m.scale.z } },
              { recordHistory: false, source: "editor" }
            );
            commitHistory?.({ kind: "player", id: "player" });
          }}
          onObjectChange={() => {
            const m = meshRef.current;
            if (!m) return;
            if (transformMode === "translate") {
              m.position.y = lockYRef.current;
              updateObject?.(
                { kind: "player", id: "player" },
                { position: { x: m.position.x, y: lockYRef.current, z: m.position.z } },
                { recordHistory: false, source: "editor" }
              );
              return;
            }
            if (transformMode === "rotate") {
              updateObject?.({ kind: "player", id: "player" }, {
                rotation: {
                  x: (m.rotation.x * 180) / Math.PI,
                  y: (m.rotation.y * 180) / Math.PI,
                  z: (m.rotation.z * 180) / Math.PI,
                },
              }, { recordHistory: false, source: "editor" });
              return;
            }
            updateObject?.(
              { kind: "player", id: "player" },
              { scale: { x: m.scale.x, y: m.scale.y, z: m.scale.z } },
              { recordHistory: false, source: "editor" }
            );
          }}
        >
          <mesh
            ref={meshRef}
            renderOrder={player.renderOrder ?? 0}
            position={[player.position.x, player.position.y, player.position.z]}
            rotation={[
              (player.rotation.x * Math.PI) / 180,
              (player.rotation.y * Math.PI) / 180,
              (player.rotation.z * Math.PI) / 180,
            ]}
            scale={[player.scale.x, player.scale.y, player.scale.z]}
            castShadow
            receiveShadow
            onPointerDown={(e) => {
              e.stopPropagation();
              if (canEdit) (useStore.getState() as unknown as { setSelectedObject?: (r: any) => void }).setSelectedObject?.({ kind: "player", id: "player" });
              executionEngineV2.spriteClicked(player.name);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              if (canEdit) setHoveredObject?.({ kind: "player", id: "player" });
            }}
            onPointerOut={() => setHoveredObject?.(null)}
          >
            <boxGeometry args={PLAYER_CONFIG.size} />
            <meshStandardMaterial color={out} transparent opacity={opacity} />
            <Edges scale={1.02} color="#22C55E" />
          </mesh>
        </TransformControls>
      ) : (
        <mesh
          ref={meshRef}
          renderOrder={player.renderOrder ?? 0}
          position={[player.position.x, player.position.y, player.position.z]}
          rotation={[
            (player.rotation.x * Math.PI) / 180,
            (player.rotation.y * Math.PI) / 180,
            (player.rotation.z * Math.PI) / 180,
          ]}
          scale={[player.scale.x, player.scale.y, player.scale.z]}
          castShadow
          receiveShadow
          onPointerDown={(e) => {
            e.stopPropagation();
            if (canEdit) (useStore.getState() as unknown as { setSelectedObject?: (r: any) => void }).setSelectedObject?.({ kind: "player", id: "player" });
            executionEngineV2.spriteClicked(player.name);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            if (canEdit) setHoveredObject?.({ kind: "player", id: "player" });
          }}
          onPointerOut={() => setHoveredObject?.(null)}
        >
          <boxGeometry args={PLAYER_CONFIG.size} />
          <meshStandardMaterial color={out} transparent opacity={opacity} />
          {isSelected ? <Edges scale={1.02} color="#22C55E" /> : isHovered ? <Edges scale={1.02} color="#FBBF24" /> : null}
        </mesh>
      )}
      
      {/* 说/思考气泡（Scratch 风格） */}
      {playerBubble ? (
        <Html
          position={[
            player.position.x,
            player.position.y + 2.15,
            player.position.z,
          ]}
          center
          style={{
            pointerEvents: 'none',
            userSelect: 'none',
            maxWidth: 280,
          }}
        >
          <div
            className={
              playerBubble.variant === "think"
                ? "px-3 py-2 rounded-2xl bg-white border-2 border-dashed border-slate-500 text-slate-900 text-sm shadow-lg text-center"
                : "px-3 py-2 rounded-xl bg-white border-2 border-slate-900 text-slate-900 text-sm shadow-lg text-center"
            }
          >
            {playerBubble.text}
          </div>
        </Html>
      ) : null}

      {/* 角色名称标签 */}
      <Html
        position={[
          player.position.x,
          player.position.y + 1,
          player.position.z,
        ]}
        center
        style={{
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        <div className="px-2 py-1 bg-slate-900/80 rounded text-xs text-white whitespace-nowrap">
          {player.name}
        </div>
      </Html>
    </group>
  );
}
