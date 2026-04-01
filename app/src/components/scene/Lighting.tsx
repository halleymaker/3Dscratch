import { LIGHTING_CONFIG } from '@/core/engine/sceneConfig';

export function Lighting() {
  return (
    <>
      {/* 环境光 */}
      <ambientLight
        intensity={LIGHTING_CONFIG.ambient.intensity}
        color={LIGHTING_CONFIG.ambient.color}
      />
      
      {/* 方向光 */}
      <directionalLight
        intensity={LIGHTING_CONFIG.directional.intensity}
        color={LIGHTING_CONFIG.directional.color}
        position={LIGHTING_CONFIG.directional.position}
        castShadow={LIGHTING_CONFIG.directional.castShadow}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={0.1}
        shadow-camera-far={50}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
      />
    </>
  );
}
