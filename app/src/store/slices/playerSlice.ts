import type { StateCreator } from 'zustand';
import type { Position, Rotation, Sprite } from '@/types';

/** 场景中「说/思考」气泡（Scratch 风格） */
export interface PlayerBubbleState {
  text: string;
  variant: 'say' | 'think';
  /** performance.now() 到达后隐藏 */
  hideAt: number;
}

export interface PlayerSlice {
  // 角色状态
  player: Sprite;

  /** 角色头顶气泡；由 looks 积木写入，Player.tsx 渲染 */
  playerBubble: PlayerBubbleState | null;
  setPlayerBubble: (text: string, seconds: number, variant: 'say' | 'think') => void;
  clearPlayerBubble: () => void;

  // 图形特效（最小实现）
  effects: {
    hue: number; // 0-100
    brightness: number; // 0-100
    ghost: number; // 0-100
  };
  setEffect: (effect: 'hue' | 'brightness' | 'ghost', value: number) => void;
  changeEffect: (effect: 'hue' | 'brightness' | 'ghost', delta: number) => void;
  clearEffects: () => void;
  
  // 角色操作方法
  setPlayerPosition: (position: Partial<Position>) => void;
  setPlayerRotation: (rotation: Partial<Rotation>) => void;
  setPlayerColor: (color: string) => void;
  setPlayerVisible: (visible: boolean) => void;
  setPlayerScale: (scale: Partial<Position>) => void;
  setPlayerName: (name: string) => void;
  setPlayerRenderOrder: (order: number) => void;
  resetPlayer: () => void;
  
  // 动画控制
  isMoving: boolean;
  isJumping: boolean;
  setIsMoving: (moving: boolean) => void;
  setIsJumping: (jumping: boolean) => void;
}

const defaultPlayer: Sprite = {
  id: 'player-1',
  name: '角色1',
  position: { x: 0, y: 0.5, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  color: '#F97316',
  visible: true,
  scale: { x: 1, y: 1, z: 1 },
  renderOrder: 0,
};

const defaultEffects = {
  hue: 0,
  brightness: 0,
  ghost: 0,
};

export const createPlayerSlice: StateCreator<PlayerSlice> = (set) => ({
  player: { ...defaultPlayer },
  playerBubble: null,
  effects: { ...defaultEffects },
  isMoving: false,
  isJumping: false,

  setPlayerBubble: (text, seconds, variant) => {
    const sec = Number(seconds);
    const durationMs = Number.isFinite(sec) && sec > 0 ? sec * 1000 : 2000;
    set({
      playerBubble: {
        text: String(text ?? ''),
        variant,
        hideAt: performance.now() + Math.max(50, durationMs),
      },
    });
  },

  clearPlayerBubble: () => set({ playerBubble: null }),

  setEffect: (effect, value) =>
    set((state) => ({
      effects: {
        ...state.effects,
        [effect]: Math.min(100, Math.max(0, value)),
      },
    })),

  changeEffect: (effect, delta) =>
    set((state) => ({
      effects: {
        ...state.effects,
        [effect]: Math.min(100, Math.max(0, state.effects[effect] + delta)),
      },
    })),

  clearEffects: () => set({ effects: { ...defaultEffects } }),
  
  setPlayerPosition: (position) =>
    set((state) => ({
      player: {
        ...state.player,
        position: { ...state.player.position, ...position },
      },
    })),
    
  setPlayerRotation: (rotation) =>
    set((state) => ({
      player: {
        ...state.player,
        rotation: { ...state.player.rotation, ...rotation },
      },
    })),
    
  setPlayerColor: (color) =>
    set((state) => ({
      player: { ...state.player, color },
    })),
    
  setPlayerVisible: (visible) =>
    set((state) => ({
      player: { ...state.player, visible },
    })),

  setPlayerScale: (scale) =>
    set((state) => ({
      player: {
        ...state.player,
        scale: { ...state.player.scale, ...scale },
      },
    })),
    
  setPlayerName: (name) =>
    set((state) => ({
      player: { ...state.player, name },
    })),

  setPlayerRenderOrder: (order) =>
    set((state) => ({
      player: { ...state.player, renderOrder: Math.min(9999, Math.max(0, Math.floor(order))) },
    })),
    
  resetPlayer: () =>
    set({
      player: { ...defaultPlayer },
      playerBubble: null,
      effects: { ...defaultEffects },
      isMoving: false,
      isJumping: false,
    }),
    
  setIsMoving: (moving) => set({ isMoving: moving }),
  setIsJumping: (jumping) => set({ isJumping: jumping }),
});
