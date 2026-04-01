import { useEffect, useMemo } from 'react';
import { executionEngineV2 } from '@/core/runtime/executionEngineV2';

export function TargetCube() {
  const name = '目标1';
  const position = useMemo(() => ({ x: 5, y: 0.5, z: 0 }), []);
  const getRadius = useMemo(() => () => 0.866, []);

  useEffect(() => {
    executionEngineV2.registerObject(name, () => position, { getRadius });
    return () => executionEngineV2.unregisterObject(name);
  }, [getRadius, name, position]);

  return (
    <mesh
      position={[position.x, position.y, position.z]}
      castShadow
      receiveShadow
      onPointerDown={(e) => {
        e.stopPropagation();
        executionEngineV2.spriteClicked(name);
      }}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#3B82F6" />
    </mesh>
  );
}

