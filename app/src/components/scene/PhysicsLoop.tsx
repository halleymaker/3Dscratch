import { useFrame } from "@react-three/fiber";
import { executionEngineV2 } from "@/core/runtime/executionEngineV2";
import { useStore } from "@/store/useStore";

export function PhysicsLoop() {
  const executionState = useStore((s) => s.executionState);
  useFrame((_, delta) => {
    if (executionState !== "running") return;
    executionEngineV2.physicsStep(delta);
  });
  return null;
}

