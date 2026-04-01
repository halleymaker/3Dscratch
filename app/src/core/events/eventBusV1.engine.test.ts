import { describe, expect, it, vi } from "vitest";
import { ExecutionEngineV2 } from "@/core/runtime/executionEngineV2";
import { RuntimeEventTypes, type RuntimeEventEnvelope } from "./runtimeEventTypes";

vi.mock("blockly/javascript", () => {
  const javascriptGenerator = {
    blockToCode: vi.fn(() => ""),
    valueToCode: vi.fn(() => ""),
  };
  return { javascriptGenerator, Order: { NONE: 0 } };
});

vi.mock("../runtime/executionEngine", () => ({
  __getPlayerController: () => ({}),
}));

vi.mock("@/store/useStore", () => {
  const state = {
    resetExecution: vi.fn(),
    startExecution: vi.fn(),
    stopExecution: vi.fn(),
    pauseExecution: vi.fn(),
    resumeExecution: vi.fn(),
    setExecutionError: vi.fn(),
    setCurrentBlockId: vi.fn(),
    player: { name: "角色1", position: { x: 0, y: 0, z: 0 } },
    setPlayerPosition: vi.fn(),
  };
  return { useStore: { getState: () => state } };
});

function emitRuntime(engine: ExecutionEngineV2, envelope: RuntimeEventEnvelope): void {
  (engine as unknown as { emitRuntime(e: RuntimeEventEnvelope): void }).emitRuntime(envelope);
}

describe("Event Bus v1 — ExecutionEngineV2 与 Read Model", () => {
  it("spriteClicked：同步更新 lastSpriteClick", () => {
    const engine = new ExecutionEngineV2();
    engine.spriteClicked("角色1");
    expect(engine.getEventReadModel().lastSpriteClick?.spriteKey).toBe("角色1");
  });

  it("stageClicked：同步更新 lastStageClickAtMs", () => {
    const engine = new ExecutionEngineV2();
    engine.stageClicked();
    expect(engine.getEventReadModel().lastStageClickAtMs).toBeGreaterThan(0);
  });

  it("emitRuntime(runtime.broadcast)：同步更新 lastBroadcast", () => {
    const engine = new ExecutionEngineV2();
    emitRuntime(engine, {
      type: RuntimeEventTypes.RUNTIME_BROADCAST,
      ts: 10,
      source: "runtime",
      payload: { message: "m1" },
    });
    expect(engine.getEventReadModel().lastBroadcast).toEqual({ name: "m1", ts: 10 });
  });

  it("emitRuntime(physics.collision)：同步写入碰撞对", () => {
    const engine = new ExecutionEngineV2();
    emitRuntime(engine, {
      type: RuntimeEventTypes.PHYSICS_COLLISION,
      ts: 20,
      source: "physics",
      payload: { aKey: "a", bKey: "b" },
    });
    expect(engine.getEventReadModel().lastCollisionPairs.get("a|b")).toBe(20);
  });

  it("emitRuntime(runtime.timer.threshold)：同步 lastTimerThreshold", () => {
    const engine = new ExecutionEngineV2();
    emitRuntime(engine, {
      type: RuntimeEventTypes.RUNTIME_TIMER_THRESHOLD,
      ts: 30,
      source: "runtime",
      payload: { hatId: "h1", seconds: 2 },
    });
    expect(engine.getEventReadModel().lastTimerThreshold?.hatId).toBe("h1");
  });

  it("emitRuntime(input.key.down)：同步 lastKeyDown", () => {
    const engine = new ExecutionEngineV2();
    emitRuntime(engine, {
      type: RuntimeEventTypes.INPUT_KEY_DOWN,
      ts: 40,
      source: "scene",
      payload: { key: "x", rawKey: "x" },
    });
    expect(engine.getEventReadModel().lastKeyDown?.key).toBe("x");
  });

  it("broadcastWait：仅由总线派发帽子，Promise 在脚本结束后 resolve", async () => {
    const engine = new ExecutionEngineV2();
    const internal = engine as unknown as {
      state: string;
      broadcastHandlers: Map<string, Set<string>>;
      scripts: Map<string, string>;
    };
    internal.state = "running";
    internal.broadcastHandlers.set("msg1", new Set(["hat1"]));
    internal.scripts.set("hat1", "void 0;");
    await engine.broadcastWait("msg1");
    expect(engine.getEventReadModel().lastBroadcast?.name).toBe("msg1");
  });

  it("broadcastWait：无接收帽子时仍 resolve", async () => {
    const engine = new ExecutionEngineV2();
    const internal = engine as unknown as { state: string };
    internal.state = "running";
    await engine.broadcastWait("none");
    expect(engine.getEventReadModel().lastBroadcast?.name).toBe("none");
  });
});
