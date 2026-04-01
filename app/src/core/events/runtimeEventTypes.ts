/**
 * Event Bus v1 — 统一事件 type 常量（避免魔法字符串散落）
 */
export const RuntimeEventTypes = {
  /** 键盘按下（已映射为 scratch 风格 key：space/up/...） */
  INPUT_KEY_DOWN: "input.key.down",
  /** 舞台/画布上精灵被点击 */
  SCENE_SPRITE_CLICKED: "scene.sprite.clicked",
  /** 舞台背景被点击 */
  SCENE_STAGE_CLICKED: "scene.stage.clicked",
  /** 物理引擎碰撞（objectKey 对） */
  PHYSICS_COLLISION: "physics.collision",
  /** 广播发送（脚本或 UI） */
  RUNTIME_BROADCAST: "runtime.broadcast",
  /** 计时器超过阈值（绿旗后秒数） */
  RUNTIME_TIMER_THRESHOLD: "runtime.timer.threshold",
  /** 响度超过阈值 */
  AUDIO_LOUDNESS_THRESHOLD: "audio.loudness.threshold",
  /** 视频运动量采样（可选） */
  VIDEO_MOTION: "video.motion",
} as const;

export type RuntimeEventTypeName = (typeof RuntimeEventTypes)[keyof typeof RuntimeEventTypes];

export type RuntimeEventSource = "scene" | "engine" | "physics" | "audio" | "runtime" | "video";

export interface RuntimeEventEnvelope<T = unknown> {
  type: string;
  ts: number;
  source: RuntimeEventSource;
  payload: T;
  meta?: {
    runId?: string;
    threadId?: string;
    spriteKey?: string;
    blockId?: string;
    /** `broadcastWait` 与总线派发配对，监听器结束后 resolve */
    broadcastWaitId?: number;
  };
}
