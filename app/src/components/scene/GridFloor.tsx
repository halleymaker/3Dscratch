import { useRef } from 'react';
import { GridHelper } from 'three';
import { SCENE_CONFIG } from '@/core/engine/sceneConfig';
import { executionEngineV2 } from '@/core/runtime/executionEngineV2';
import { useStore } from '@/store/useStore';

export function GridFloor() {
  const gridRef = useRef<GridHelper>(null);
  
  return (
    <gridHelper
      ref={gridRef}
      args={[
        SCENE_CONFIG.gridSize,
        SCENE_CONFIG.gridDivisions,
        SCENE_CONFIG.gridColor,
        SCENE_CONFIG.gridColor,
      ]}
      position={[0, 0, 0]}
      onPointerDown={() => {
        (useStore.getState() as unknown as { setSelectedObject?: (r: any) => void }).setSelectedObject?.(null);
        executionEngineV2.stageClicked();
      }}
    />
  );
}
