import { RuntimeEventTypes, type RuntimeEventEnvelope } from "./runtimeEventTypes";

/**
 * Sensing / 侦测 侧可读的「事件态」快照（由引擎在 bus emit 时同步更新）
 */
export interface EventReadModelSnapshot {
  /** 最近一次广播 */
  lastBroadcast: { name: string; ts: number } | null;
  /** 最近一次键盘事件（映射后 key） */
  lastKeyDown: { key: string; rawKey: string; ts: number } | null;
  /** 最近一次精灵点击（objectKey） */
  lastSpriteClick: { spriteKey: string; ts: number } | null;
  /** 最近一次舞台点击时间 */
  lastStageClickAtMs: number;
  /**
   * 碰撞对 -> 最后发生时间（规范化 key：a|b 字典序）
   */
  lastCollisionPairs: Map<string, number>;
  /** 最近一次计时器阈值触发 */
  lastTimerThreshold: { hatId: string; seconds: number; ts: number } | null;
  /** 最近一次响度阈值触发 */
  lastLoudnessThreshold: { threshold: number; ts: number } | null;
  /** 视频运动量快照 0~100 */
  videoMotion: number;
}

export function createEventReadModel(): EventReadModelSnapshot {
  return {
    lastBroadcast: null,
    lastKeyDown: null,
    lastSpriteClick: null,
    lastStageClickAtMs: 0,
    lastCollisionPairs: new Map(),
    lastTimerThreshold: null,
    lastLoudnessThreshold: null,
    videoMotion: 0,
  };
}

export function collisionPairKey(a: string, b: string): string {
  return [a, b].sort().join("|");
}

/** 根据 envelope 更新快照（引擎可在 emit 前调用，保证同步可读） */
export function applyEnvelopeToReadModel(
  model: EventReadModelSnapshot,
  envelope: RuntimeEventEnvelope
): void {
  const { type, ts, payload } = envelope;
  switch (type) {
    case RuntimeEventTypes.RUNTIME_BROADCAST: {
      const p = payload as { message?: string };
      if (p?.message) model.lastBroadcast = { name: p.message, ts };
      break;
    }
    case RuntimeEventTypes.INPUT_KEY_DOWN: {
      const p = payload as { key?: string; rawKey?: string };
      model.lastKeyDown = { key: String(p?.key ?? ""), rawKey: String(p?.rawKey ?? ""), ts };
      break;
    }
    case RuntimeEventTypes.SCENE_SPRITE_CLICKED: {
      const p = payload as { spriteKey?: string };
      if (p?.spriteKey) model.lastSpriteClick = { spriteKey: p.spriteKey, ts };
      break;
    }
    case RuntimeEventTypes.SCENE_STAGE_CLICKED: {
      model.lastStageClickAtMs = ts;
      break;
    }
    case RuntimeEventTypes.PHYSICS_COLLISION: {
      const p = payload as { aKey?: string; bKey?: string };
      if (p?.aKey && p?.bKey) {
        model.lastCollisionPairs.set(collisionPairKey(p.aKey, p.bKey), ts);
      }
      break;
    }
    case RuntimeEventTypes.RUNTIME_TIMER_THRESHOLD: {
      const p = payload as { hatId?: string; seconds?: number };
      model.lastTimerThreshold = {
        hatId: String(p?.hatId ?? ""),
        seconds: Number(p?.seconds ?? 0),
        ts,
      };
      break;
    }
    case RuntimeEventTypes.AUDIO_LOUDNESS_THRESHOLD: {
      const p = payload as { threshold?: number };
      model.lastLoudnessThreshold = { threshold: Number(p?.threshold ?? 0), ts };
      break;
    }
    case RuntimeEventTypes.VIDEO_MOTION: {
      const p = payload as { motion?: number };
      if (typeof p?.motion === "number") model.videoMotion = p.motion;
      break;
    }
    default:
      break;
  }
}
