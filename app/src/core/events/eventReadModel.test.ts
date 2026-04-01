import { describe, expect, it } from "vitest";
import {
  applyEnvelopeToReadModel,
  collisionPairKey,
  createEventReadModel,
} from "./eventReadModel";
import { RuntimeEventTypes } from "./runtimeEventTypes";

describe("EventReadModel + envelope", () => {
  it("input.key.down 更新 lastKeyDown", () => {
    const m = createEventReadModel();
    applyEnvelopeToReadModel(m, {
      type: RuntimeEventTypes.INPUT_KEY_DOWN,
      ts: 100,
      source: "scene",
      payload: { key: "space", rawKey: " " },
    });
    expect(m.lastKeyDown).toEqual({ key: "space", rawKey: " ", ts: 100 });
  });

  it("scene.sprite.clicked 更新 lastSpriteClick", () => {
    const m = createEventReadModel();
    applyEnvelopeToReadModel(m, {
      type: RuntimeEventTypes.SCENE_SPRITE_CLICKED,
      ts: 200,
      source: "scene",
      payload: { spriteKey: "id-1" },
    });
    expect(m.lastSpriteClick).toEqual({ spriteKey: "id-1", ts: 200 });
  });

  it("scene.stage.clicked 更新 lastStageClickAtMs", () => {
    const m = createEventReadModel();
    applyEnvelopeToReadModel(m, {
      type: RuntimeEventTypes.SCENE_STAGE_CLICKED,
      ts: 300,
      source: "scene",
      payload: {},
    });
    expect(m.lastStageClickAtMs).toBe(300);
  });

  it("runtime.broadcast 更新 lastBroadcast", () => {
    const m = createEventReadModel();
    applyEnvelopeToReadModel(m, {
      type: RuntimeEventTypes.RUNTIME_BROADCAST,
      ts: 400,
      source: "runtime",
      payload: { message: "hello" },
    });
    expect(m.lastBroadcast).toEqual({ name: "hello", ts: 400 });
  });

  it("physics.collision 写入 lastCollisionPairs", () => {
    const m = createEventReadModel();
    applyEnvelopeToReadModel(m, {
      type: RuntimeEventTypes.PHYSICS_COLLISION,
      ts: 500,
      source: "physics",
      payload: { aKey: "b", bKey: "a" },
    });
    expect(m.lastCollisionPairs.get(collisionPairKey("a", "b"))).toBe(500);
  });

  it("runtime.timer.threshold 更新 lastTimerThreshold", () => {
    const m = createEventReadModel();
    applyEnvelopeToReadModel(m, {
      type: RuntimeEventTypes.RUNTIME_TIMER_THRESHOLD,
      ts: 600,
      source: "runtime",
      payload: { hatId: "hat1", seconds: 5 },
    });
    expect(m.lastTimerThreshold).toEqual({
      hatId: "hat1",
      seconds: 5,
      ts: 600,
    });
  });

  it("audio.loudness.threshold 更新 lastLoudnessThreshold", () => {
    const m = createEventReadModel();
    applyEnvelopeToReadModel(m, {
      type: RuntimeEventTypes.AUDIO_LOUDNESS_THRESHOLD,
      ts: 700,
      source: "audio",
      payload: { threshold: 30 },
    });
    expect(m.lastLoudnessThreshold).toEqual({ threshold: 30, ts: 700 });
  });

  it("video.motion 更新 videoMotion", () => {
    const m = createEventReadModel();
    applyEnvelopeToReadModel(m, {
      type: RuntimeEventTypes.VIDEO_MOTION,
      ts: 800,
      source: "video",
      payload: { motion: 42 },
    });
    expect(m.videoMotion).toBe(42);
  });
});
