import type { StateCreator } from "zustand";
import type { SceneObjectRef, Sprite } from "@/types";
import { Raycaster, Plane, Vector3 } from "three";

export type TransformMode = "translate" | "rotate" | "scale";

export interface TransformAxisVisibility {
  x: boolean;
  y: boolean;
  z: boolean;
}

export interface TransformSnapSettings {
  /** 平移吸附（世界单位）；0 表示关闭 */
  translate: number;
  /** 旋转吸附（度）；0 表示关闭 */
  rotateDeg: number;
  /** 缩放吸附；0 表示关闭 */
  scale: number;
}

export interface HistoryEntry {
  ref: SceneObjectRef;
  before: Sprite;
  after: Sprite;
  ts: number;
  label?: string;
}

export interface EditorSlice {
  // selection/hover
  hoveredObject: SceneObjectRef | null;
  setHoveredObject: (ref: SceneObjectRef | null) => void;

  // transform
  transformMode: TransformMode;
  setTransformMode: (mode: TransformMode) => void;
  transformAxes: TransformAxisVisibility;
  setTransformAxes: (axes: Partial<TransformAxisVisibility>) => void;
  snap: TransformSnapSettings;
  setSnap: (patch: Partial<TransformSnapSettings>) => void;

  // unified object ops
  getObject: (ref: SceneObjectRef | null) => Sprite | null;
  updateObject: (
    ref: SceneObjectRef,
    patch: Partial<Sprite>,
    opts?: { recordHistory?: boolean; label?: string; source?: "editor" | "runtime" }
  ) => void;
  setObjectSnapshot: (
    ref: SceneObjectRef,
    next: Sprite,
    opts?: { recordHistory?: boolean; label?: string; source?: "editor" | "runtime" }
  ) => void;

  // history (undo/redo)
  history: {
    past: HistoryEntry[];
    future: HistoryEntry[];
    pending: { ref: SceneObjectRef; before: Sprite; label?: string } | null;
  };
  beginHistory: (ref: SceneObjectRef, label?: string) => void;
  commitHistory: (ref: SceneObjectRef) => void;
  undo: () => void;
  redo: () => void;
  clearHistory: () => void;
  cancelPendingHistory: () => void;
  /** 运行会话开始/结束：清理编辑态 transient 状态 */
  resetEditorTransients: () => void;

  // runtime session UX
  savedSelectionBeforeRun: SceneObjectRef | null;
  saveSelectionBeforeRun: () => void;
  restoreSelectionAfterRun: () => void;

  /** ESC：取消当前拖拽（回滚到 beginHistory 之前） */
  cancelActiveTransform: () => void;

  // prefab library UX
  prefabFavorites: string[];
  prefabRecents: string[];
  togglePrefabFavorite: (prefabId: string) => void;
  recordPrefabRecent: (prefabId: string) => void;

  // scene drop (raycast bridge)
  sceneRaycast: { camera: any; domElement: HTMLElement } | null;
  setSceneRaycast: (v: { camera: any; domElement: HTMLElement } | null) => void;
  raycastToGround: (clientX: number, clientY: number) => { x: number; y: number; z: number } | null;
}

function mergeSprite(cur: Sprite, patch: Partial<Sprite>): Sprite {
  return {
    ...cur,
    ...patch,
    position: patch.position ? { ...cur.position, ...patch.position } : cur.position,
    rotation: patch.rotation ? { ...cur.rotation, ...patch.rotation } : cur.rotation,
    scale: patch.scale ? { ...cur.scale, ...patch.scale } : cur.scale,
  };
}

function normalizeTransformMode(m: unknown): TransformMode {
  return m === "rotate" ? "rotate" : m === "scale" ? "scale" : "translate";
}

export const createEditorSlice: StateCreator<EditorSlice, [], [], EditorSlice> = (set, get) => ({
  hoveredObject: null,
  setHoveredObject: (ref) => set({ hoveredObject: ref }),

  transformMode: "translate",
  setTransformMode: (mode) => set({ transformMode: normalizeTransformMode(mode) }),
  transformAxes: { x: true, y: true, z: true },
  setTransformAxes: (axes) =>
    set((state) => ({
      transformAxes: { ...state.transformAxes, ...axes },
    })),
  snap: { translate: 0, rotateDeg: 0, scale: 0 },
  setSnap: (patch) => set((state) => ({ snap: { ...state.snap, ...patch } })),

  getObject: (ref) => {
    if (!ref) return null;
    const state = get() as unknown as { player: Sprite; project: { sprites: Sprite[] } };
    if (ref.kind === "player") return state.player;
    return state.project.sprites.find((s) => s.id === ref.id) ?? null;
  },

  updateObject: (ref, patch, opts) => {
    const source = opts?.source ?? "editor";
    const exec = (get() as unknown as { executionState?: string }).executionState ?? "idle";
    const canEditorWrite = exec !== "running" && exec !== "paused";
    const canRuntimeWrite = exec === "running" || exec === "paused";
    if (source === "editor" && !canEditorWrite) return;
    if (source === "runtime" && !canRuntimeWrite) return;
    const recordHistory = opts?.recordHistory !== false;
    const before = get().getObject(ref);
    if (!before) return;
    const after = mergeSprite(before, patch);
    get().setObjectSnapshot(ref, after, { recordHistory, label: opts?.label, source });
  },

  setObjectSnapshot: (ref, next, opts) => {
    const source = opts?.source ?? "editor";
    const exec = (get() as unknown as { executionState?: string }).executionState ?? "idle";
    const canEditorWrite = exec !== "running" && exec !== "paused";
    const canRuntimeWrite = exec === "running" || exec === "paused";
    if (source === "editor" && !canEditorWrite) return;
    if (source === "runtime" && !canRuntimeWrite) return;
    const recordHistory = opts?.recordHistory !== false;
    const before = get().getObject(ref);
    if (!before) return;
    if (ref.kind === "player") {
      // 玩家不参与 project dirty；直接覆盖 player 快照
      set({ player: { ...next } } as any);
    } else {
      // 项目精灵写回必须走 projectSlice action，保证 updatedAt/isDirty
      (get() as unknown as { updateProjectSpriteById?: (id: string, patch: Partial<Sprite>) => void }).updateProjectSpriteById?.(
        ref.id,
        { ...next }
      );
    }

    if (!recordHistory) return;
    const entry: HistoryEntry = {
      ref,
      before,
      after: next,
      ts: Date.now(),
      label: opts?.label,
    };
    set((state) => ({
      history: {
        past: [...state.history.past, entry].slice(-200),
        future: [],
        pending: state.history.pending,
      },
    }));
  },

  history: { past: [], future: [], pending: null },
  savedSelectionBeforeRun: null,
  prefabFavorites: [],
  prefabRecents: [],
  sceneRaycast: null,

  beginHistory: (ref, label) => {
    const before = get().getObject(ref);
    if (!before) return;
    set((state) => ({
      history: { ...state.history, pending: { ref, before: { ...before }, label } },
    }));
  },

  commitHistory: (ref) => {
    const pending = get().history.pending;
    if (!pending) return;
    if (pending.ref.kind !== ref.kind || pending.ref.id !== ref.id) return;
    const after = get().getObject(ref);
    if (!after) return;
    const entry: HistoryEntry = {
      ref,
      before: pending.before,
      after,
      ts: Date.now(),
      label: pending.label,
    };
    set((state) => ({
      history: {
        past: [...state.history.past, entry].slice(-200),
        future: [],
        pending: null,
      },
    }));
  },

  undo: () => {
    const { past } = get().history;
    const last = past[past.length - 1];
    if (!last) return;
    get().setObjectSnapshot(last.ref, last.before, { recordHistory: false, source: "editor" });
    set((state) => ({
      history: {
        past: state.history.past.slice(0, -1),
        future: [last, ...state.history.future].slice(0, 200),
        pending: null,
      },
    }));
  },

  redo: () => {
    const { future } = get().history;
    const next = future[0];
    if (!next) return;
    get().setObjectSnapshot(next.ref, next.after, { recordHistory: false, source: "editor" });
    set((state) => ({
      history: {
        past: [...state.history.past, next].slice(-200),
        future: state.history.future.slice(1),
        pending: null,
      },
    }));
  },

  clearHistory: () => set({ history: { past: [], future: [], pending: null } }),
  cancelPendingHistory: () => set((state) => ({ history: { ...state.history, pending: null } })),
  resetEditorTransients: () =>
    set((state) => ({
      hoveredObject: null,
      history: { ...state.history, pending: null },
    })),

  saveSelectionBeforeRun: () => {
    const sel = (get() as unknown as { selectedObject?: SceneObjectRef | null }).selectedObject ?? null;
    set({ savedSelectionBeforeRun: sel });
  },

  restoreSelectionAfterRun: () => {
    const sel = get().savedSelectionBeforeRun;
    if (!sel) return;
    (get() as unknown as { setSelectedObject?: (r: SceneObjectRef | null) => void }).setSelectedObject?.(sel);
    set({ savedSelectionBeforeRun: null });
  },

  cancelActiveTransform: () => {
    const pending = get().history.pending;
    if (!pending) return;
    // 回滚到 beginHistory 前快照，不入历史
    get().setObjectSnapshot(pending.ref, pending.before, { recordHistory: false, source: "editor" });
    set((state) => ({ history: { ...state.history, pending: null } }));
  },

  togglePrefabFavorite: (prefabId) => {
    const id = String(prefabId ?? "").trim();
    if (!id) return;
    set((state) => {
      const has = state.prefabFavorites.includes(id);
      const next = has ? state.prefabFavorites.filter((x) => x !== id) : [id, ...state.prefabFavorites];
      return { prefabFavorites: next.slice(0, 50) };
    });
  },

  recordPrefabRecent: (prefabId) => {
    const id = String(prefabId ?? "").trim();
    if (!id) return;
    set((state) => ({ prefabRecents: [id, ...state.prefabRecents.filter((x) => x !== id)].slice(0, 20) }));
  },

  setSceneRaycast: (v) => set({ sceneRaycast: v }),

  raycastToGround: (clientX, clientY) => {
    const ctx = get().sceneRaycast;
    if (!ctx?.camera || !ctx?.domElement) return null;
    const rect = ctx.domElement.getBoundingClientRect();
    const xNdc = ((clientX - rect.left) / rect.width) * 2 - 1;
    const yNdc = -(((clientY - rect.top) / rect.height) * 2 - 1);
    const raycaster = new Raycaster();
    raycaster.setFromCamera({ x: xNdc, y: yNdc } as any, ctx.camera);
    const plane = new Plane(new Vector3(0, 1, 0), 0); // y=0 ground
    const out = new Vector3();
    const hit = raycaster.ray.intersectPlane(plane, out);
    if (!hit) return null;
    return { x: out.x, y: 0, z: out.z };
  },
});

