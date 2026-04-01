import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { useStore } from "@/store/useStore";

export function SceneRaycastBridge() {
  const { camera, gl } = useThree();

  useEffect(() => {
    useStore.getState().setSceneRaycast?.({ camera, domElement: gl.domElement });
    return () => useStore.getState().setSceneRaycast?.(null);
  }, [camera, gl]);

  return null;
}

