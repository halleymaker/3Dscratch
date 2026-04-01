import type { StateCreator } from 'zustand';
import type { Project, SceneConfig, SceneObjectRef, Sprite } from '@/types';

export interface ProjectSlice {
  // 项目状态
  project: Project;
  isDirty: boolean;
  /** 当前选中的对象（玩家/项目精灵） */
  selectedObject: SceneObjectRef | null;
  /** 兼容字段：旧面板/逻辑仍可能读取 */
  selectedSpriteId: string | null;
  /** 编辑器变换模式（统一用于玩家与精灵） */
  transformMode: "translate" | "rotate" | "scale";
  
  // 项目操作方法
  setProjectName: (name: string) => void;
  setSceneConfig: (config: Partial<SceneConfig>) => void;
  setBlocksXml: (xml: string) => void;
  addProjectSprite: (sprite: Sprite) => void;
  upsertProjectSprite: (sprite: Sprite) => void;
  setProjectSprites: (sprites: Sprite[]) => void;
  updateProjectSpriteById: (id: string, patch: Partial<Sprite>) => void;
  updateProjectSpritesById: (updates: Array<{ id: string; patch: Partial<Sprite> }>) => void;
  renameProjectSpriteById: (id: string, name: string) => void;
  removeProjectSpriteById: (id: string) => void;
  setSelectedObject: (ref: SceneObjectRef | null) => void;
  /** 兼容：只选中 sprite */
  setSelectedSpriteId: (id: string | null) => void;
  setTransformMode: (mode: "translate" | "rotate" | "scale") => void;
  markAsDirty: () => void;
  markAsSaved: () => void;
  resetProject: () => void;
}

const defaultProject: Project = {
  id: 'project-1',
  name: '我的第一个3D项目',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  version: '1.0.0',
  scene: {
    backgroundColor: '#0F172A',
    gridVisible: true,
    lighting: 'daytime',
  },
  sprites: [
    {
      id: 'target-1',
      name: '目标1',
      position: { x: 5, y: 0.5, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      color: '#3B82F6',
      visible: true,
      scale: { x: 1, y: 1, z: 1 },
      prefabId: "basic.box",
      physicsBodyType: "static",
      materialId: "mat.plastic",
      physics: { friction: 0.3, bounciness: 0.0, trigger: false },
      renderOrder: 0,
    },
  ],
  blocksXml: '',
};

export const createProjectSlice: StateCreator<ProjectSlice> = (set) => ({
  project: { ...defaultProject },
  isDirty: false,
  selectedObject: null,
  selectedSpriteId: null,
  transformMode: "translate",
  
  setProjectName: (name) =>
    set((state) => ({
      project: {
        ...state.project,
        name,
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    })),
    
  setSceneConfig: (config) =>
    set((state) => ({
      project: {
        ...state.project,
        scene: { ...state.project.scene, ...config },
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    })),
    
  setBlocksXml: (xml) =>
    set((state) => ({
      project: {
        ...state.project,
        blocksXml: xml,
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    })),

  addProjectSprite: (sprite) =>
    set((state) => ({
      project: {
        ...state.project,
        sprites: [...state.project.sprites, sprite],
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    })),

  upsertProjectSprite: (sprite) =>
    set((state) => {
      const idx = state.project.sprites.findIndex((s) => s.id === sprite.id);
      const sprites =
        idx >= 0
          ? state.project.sprites.map((s) => (s.id === sprite.id ? { ...s, ...sprite } : s))
          : [...state.project.sprites, sprite];
      return {
        project: {
          ...state.project,
          sprites,
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    }),

  setProjectSprites: (sprites) =>
    set((state) => ({
      project: {
        ...state.project,
        sprites: [...sprites],
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    })),

  updateProjectSpriteById: (id, patch) =>
    set((state) => ({
      project: {
        ...state.project,
        sprites: state.project.sprites.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    })),

  updateProjectSpritesById: (updates) =>
    set((state) => {
      if (!updates?.length) return state;
      const patchMap = new Map(updates.map((u) => [u.id, u.patch] as const));
      return {
        project: {
          ...state.project,
          sprites: state.project.sprites.map((s) => {
            const p = patchMap.get(s.id);
            return p ? { ...s, ...p } : s;
          }),
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    }),

  renameProjectSpriteById: (id, name) =>
    set((state) => ({
      project: {
        ...state.project,
        sprites: state.project.sprites.map((s) => (s.id === id ? { ...s, name } : s)),
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    })),

  removeProjectSpriteById: (id) =>
    set((state) => ({
      project: {
        ...state.project,
        sprites: state.project.sprites.filter((s) => s.id !== id),
        updatedAt: new Date().toISOString(),
      },
      selectedObject:
        state.selectedObject?.kind === "sprite" && state.selectedObject.id === id ? null : state.selectedObject,
      selectedSpriteId: state.selectedSpriteId === id ? null : state.selectedSpriteId,
      isDirty: true,
    })),

  setSelectedObject: (ref) =>
    set(() => ({
      selectedObject: ref,
      selectedSpriteId: ref?.kind === "sprite" ? ref.id : null,
    })),

  setSelectedSpriteId: (id) =>
    set(() => ({
      selectedSpriteId: id,
      selectedObject: id ? ({ kind: "sprite", id } as SceneObjectRef) : null,
    })),

  setTransformMode: (mode) =>
    set(() => ({
      transformMode: mode === "rotate" ? "rotate" : mode === "scale" ? "scale" : "translate",
    })),
    
  markAsDirty: () => set({ isDirty: true }),
  
  markAsSaved: () => set({ isDirty: false }),
  
  resetProject: () =>
    set({
      project: { ...defaultProject },
      isDirty: false,
      selectedObject: null,
      selectedSpriteId: null,
    }),
});
