// 3D场景配置

export const SCENE_CONFIG = {
  gridSize: 20,
  gridDivisions: 20,
  gridColor: '#334155',
  backgroundColor: '#0F172A',
  cameraPosition: [8, 8, 8] as [number, number, number],
  cameraTarget: [0, 0, 0] as [number, number, number],
};

export const LIGHTING_CONFIG = {
  ambient: {
    intensity: 0.5,
    color: '#ffffff',
  },
  directional: {
    intensity: 1,
    color: '#ffffff',
    position: [5, 10, 5] as [number, number, number],
    castShadow: true,
  },
};

export const PLAYER_CONFIG = {
  size: [1, 1, 1] as [number, number, number],
  defaultColor: '#F97316',
  defaultPosition: [0, 0.5, 0] as [number, number, number],
  moveDuration: 500, // ms
  rotateDuration: 300, // ms
  jumpHeight: 1.5,
  jumpDuration: 500, // ms
};
