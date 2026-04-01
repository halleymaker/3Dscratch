import { useRef, useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { SCENE_CONFIG } from '@/core/engine/sceneConfig';
import { executionEngineV2 } from '@/core/runtime/executionEngineV2';

export function CameraController() {
  const controlsRef = useRef<any>(null);
  const { camera } = useThree();
  
  // 初始化相机位置
  useEffect(() => {
    if (camera) {
      camera.position.set(...SCENE_CONFIG.cameraPosition);
      camera.lookAt(...SCENE_CONFIG.cameraTarget);
    }
  }, [camera]);
  
  const api = useMemo(() => {
    return {
      setControlsEnabled(enabled: boolean) {
        if (controlsRef.current) controlsRef.current.enabled = enabled;
      },
      setTarget(target: { x: number; y: number; z: number }) {
        if (controlsRef.current?.target) {
          controlsRef.current.target.set(target.x, target.y, target.z);
        }
      },
      setPosition(position: { x: number; y: number; z: number }) {
        camera.position.set(position.x, position.y, position.z);
      },
      lookAt(target: { x: number; y: number; z: number }) {
        camera.lookAt(target.x, target.y, target.z);
      },
      reset() {
        if (controlsRef.current) controlsRef.current.reset();
        camera.position.set(...SCENE_CONFIG.cameraPosition);
        camera.lookAt(...SCENE_CONFIG.cameraTarget);
      },
    };
  }, [camera]);

  // 向引擎注册最小控制 API（不穿透：Scene 只提供能力，不参与脚本逻辑）
  useEffect(() => {
    executionEngineV2.registerCameraControls(api);
    return () => {
      executionEngineV2.registerCameraControls(null);
    };
  }, [api]);
  
  return (
    <OrbitControls
      ref={controlsRef}
      camera={camera}
      enablePan={true}
      enableZoom={true}
      enableRotate={true}
      minDistance={3}
      maxDistance={30}
      minPolarAngle={0}
      maxPolarAngle={Math.PI / 2 - 0.1}
      target={SCENE_CONFIG.cameraTarget}
    />
  );
}
