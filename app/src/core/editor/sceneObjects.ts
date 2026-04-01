import type { SceneObjectRef, Sprite } from "@/types";
import { useStore } from "@/store/useStore";

export function getSceneObject(ref: SceneObjectRef | null): Sprite | null {
  if (!ref) return null;
  const state = useStore.getState();
  if (ref.kind === "player") return state.player;
  return state.project.sprites.find((s) => s.id === ref.id) ?? null;
}

export function setSelectedObject(ref: SceneObjectRef | null): void {
  (useStore.getState() as unknown as { setSelectedObject?: (r: SceneObjectRef | null) => void }).setSelectedObject?.(ref);
}

export function canEditNow(): boolean {
  const s = useStore.getState().executionState;
  return s !== "running" && s !== "paused";
}

