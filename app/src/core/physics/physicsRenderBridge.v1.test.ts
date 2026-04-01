import { describe, expect, it, vi } from "vitest";

const bridgeMocks = vi.hoisted(() => ({
  setPlayerPosition: vi.fn(),
  updateProjectSpritesById: vi.fn(),
}));

vi.mock("@/store/useStore", () => ({
  useStore: {
    getState: () => ({
      player: {
        id: "player-1",
        name: "角色1",
        position: { x: 0, y: 1, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
      project: {
        sprites: [
          {
            id: "target-1",
            name: "目标1",
            position: { x: 4, y: 0.5, z: 0 },
            scale: { x: 1, y: 1, z: 1 },
            rotation: { x: 0, y: 0, z: 0 },
            color: "#3B82F6",
            visible: true,
            renderOrder: 0,
          },
        ],
      },
      setPlayerPosition: bridgeMocks.setPlayerPosition,
      updateProjectSpritesById: bridgeMocks.updateProjectSpritesById,
      stopExecution: vi.fn(),
      setCurrentBlockId: vi.fn(),
    }),
  },
}));

vi.mock("blockly/javascript", () => {
  const javascriptGenerator = { blockToCode: vi.fn(() => ""), valueToCode: vi.fn(() => "") };
  return { javascriptGenerator, Order: { NONE: 0 } };
});

vi.mock("@/core/runtime/executionEngine", () => ({
  __getPlayerController: () => ({}),
}));

import { ExecutionEngineV2 } from "@/core/runtime/executionEngineV2";
import { RuntimeEventTypes } from "@/core/events/runtimeEventTypes";

describe("Physics ↔ Render Bridge v1", () => {
  it("enable → dynamic 精灵注册 → physicsStep 批量写回 Store", () => {
    bridgeMocks.setPlayerPosition.mockClear();
    bridgeMocks.updateProjectSpritesById.mockClear();

    const engine = new ExecutionEngineV2();
    (engine as unknown as { state: string }).state = "running";
    engine.enablePhysics(true);

    engine.registerObject("target-1", () => ({ x: 4, y: 0.5, z: 0 }), {
      getHalfExtents: () => ({ x: 0.5, y: 0.5, z: 0.5 }),
      getRadius: () => 0.866,
      physicsBodyType: "dynamic",
    });

    engine.physicsStep(1 / 60);

    expect(bridgeMocks.setPlayerPosition).toHaveBeenCalled();
    expect(bridgeMocks.updateProjectSpritesById).toHaveBeenCalled();
    const batch = bridgeMocks.updateProjectSpritesById.mock.calls[0][0];
    expect(Array.isArray(batch)).toBe(true);
    expect(batch.some((u: { id: string }) => u.id === "target-1")).toBe(true);
  });

  it("stopExecution 后 physicsStep 不写回（物理已关闭）", () => {
    bridgeMocks.setPlayerPosition.mockClear();
    bridgeMocks.updateProjectSpritesById.mockClear();

    const engine = new ExecutionEngineV2();
    (engine as unknown as { state: string }).state = "running";
    engine.enablePhysics(true);
    engine.stopExecution();

    engine.physicsStep(1 / 60);

    expect(bridgeMocks.setPlayerPosition).not.toHaveBeenCalled();
    expect(bridgeMocks.updateProjectSpritesById).not.toHaveBeenCalled();
  });
});

describe("碰撞 → emitRuntime（与引擎 enablePhysics 同构）", () => {
  it("PhysicsManager onCollision 可链路到 PHYSICS_COLLISION 信封", async () => {
    const emitRuntime = vi.fn();
    const { PhysicsManager } = await import("./physicsManager");

    const pm = new PhysicsManager();
    let pos = { x: 0, y: 1, z: 0 };
    pm.registerObject({
      objectKey: "wall",
      getPosition: () => ({ x: 0, y: 1, z: 0 }),
      getHalfExtents: () => ({ x: 0.5, y: 0.5, z: 0.5 }),
      type: "static",
    });
    pm.enable(true, {
      playerKey: "player",
      getPlayerPos: () => pos,
      onCollision: (e) => {
        emitRuntime({
          type: RuntimeEventTypes.PHYSICS_COLLISION,
          ts: Date.now(),
          source: "physics",
          payload: { aKey: e.a, bKey: e.b },
        });
      },
    });
    pm.step(1 / 60, (r) => {
      pos = r.player;
    });
    expect(emitRuntime).toHaveBeenCalled();
    expect(emitRuntime.mock.calls[0][0].payload).toMatchObject({
      aKey: expect.any(String),
      bKey: expect.any(String),
    });
  });
});
