import { describe, expect, it, vi } from "vitest";
import { ExecutionEngineV2 } from "./executionEngineV2";

vi.mock("@/store/useStore", () => {
  const state = {
    resetExecution: vi.fn(),
    startExecution: vi.fn(),
    stopExecution: vi.fn(),
    pauseExecution: vi.fn(),
    resumeExecution: vi.fn(),
    setExecutionError: vi.fn(),
    setCurrentBlockId: vi.fn(),
    setPlayerPosition: vi.fn(),
    player: { name: "角色1", position: { x: 0, y: 1, z: 0 }, color: "#ff0000" },
    project: { sprites: [{ id: "t1", name: "目标1", color: "#00ff00", position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, visible: true, scale: { x: 1, y: 1, z: 1 } }] },
  };
  return { useStore: { getState: () => state } };
});

vi.mock("./executionEngine", () => {
  return { __getPlayerController: () => ({ __mockPlayer: true }) };
});

describe("Phase3 sensing remaining", () => {
  it("touchingObject uses registered objects", () => {
    const engine = new ExecutionEngineV2();
    engine.registerObject("角色1", () => ({ x: 0, y: 0, z: 0 }), { getRadius: () => 1, getHalfExtents: () => ({ x: 1, y: 1, z: 1 }) });
    engine.registerObject("目标1", () => ({ x: 0.5, y: 0, z: 0 }), { getRadius: () => 1, getHalfExtents: () => ({ x: 1, y: 1, z: 1 }) });
    expect(engine.isTouchingObject("目标1")).toBe(true);
    expect(engine.isTouchingObject("不存在")).toBe(false);
  });

  it("touchingColor matches by touching + hex color", () => {
    const engine = new ExecutionEngineV2();
    engine.registerObject("角色1", () => ({ x: 0, y: 0, z: 0 }), { getRadius: () => 1 });
    engine.registerObject("目标1", () => ({ x: 0.5, y: 0, z: 0 }), { getRadius: () => 1 });
    expect(engine.isTouchingColor("#00ff00")).toBe(true);
    expect(engine.isTouchingColor("#0000ff")).toBe(false);
  });

  it("colorIsTouchingColor uses player color as reference", () => {
    const engine = new ExecutionEngineV2();
    engine.registerObject("角色1", () => ({ x: 0, y: 0, z: 0 }), { getRadius: () => 1 });
    engine.registerObject("目标1", () => ({ x: 0.5, y: 0, z: 0 }), { getRadius: () => 1 });
    expect(engine.isColorTouchingColor("#ff0000", "#00ff00")).toBe(true);
    expect(engine.isColorTouchingColor("#123456", "#00ff00")).toBe(false);
  });

  it("distanceTo computes 3D distance for objects", () => {
    const engine = new ExecutionEngineV2();
    engine.registerObject("角色1", () => ({ x: 0, y: 0, z: 0 }));
    engine.registerObject("目标1", () => ({ x: 3, y: 4, z: 0 }));
    expect(engine.distanceTo("目标1")).toBe(5);
  });

  it("distanceTo mouse uses screen-distance fallback", async () => {
    const engine = new ExecutionEngineV2();
    engine.registerObject("角色1", () => ({ x: 0, y: 0, z: 0 }));
    const ws = { getTopBlocks: () => [] } as unknown as import("blockly").Workspace;
    await engine.executeFromWorkspace(ws);
    window.dispatchEvent(new MouseEvent("mousemove", { clientX: 3, clientY: 4 }));
    expect(engine.distanceTo("_mouse_")).toBe(5);
    engine.stopExecution();
  });

  it("of/dragMode/username cover extra branches", () => {
    const engine = new ExecutionEngineV2();
    engine.registerObject("A", () => ({ x: 1, y: 2, z: 3 }));
    expect(engine.getObjectProperty("A", "x")).toBe(1);
    expect(engine.getObjectProperty("A", "y")).toBe(2);
    expect(engine.getObjectProperty("A", "z")).toBe(3);
    expect(engine.getObjectProperty("missing", "x")).toBe(0);

    engine.setDragMode("draggable");
    expect(engine.getDragMode()).toBe("draggable");
    engine.setDragMode("not draggable");
    expect(engine.getDragMode()).toBe("not draggable");

    const prev = (globalThis as unknown as { localStorage?: unknown }).localStorage;
    (globalThis as unknown as { localStorage?: unknown }).localStorage = {
      getItem: () => {
        throw new Error("boom");
      },
    };
    expect(engine.getUsername()).toBe("guest");
    (globalThis as unknown as { localStorage?: unknown }).localStorage = prev;
  });

  it("touchingObject falls back to sphere when AABB missing", () => {
    const engine = new ExecutionEngineV2();
    engine.registerObject("角色1", () => ({ x: 0, y: 0, z: 0 }), { getRadius: () => 1 });
    engine.registerObject("B", () => ({ x: 1.5, y: 0, z: 0 }), { getRadius: () => 1 });
    expect(engine.isTouchingObject("B")).toBe(true);
  });

  it("current/daysSince2000/username return stable types", () => {
    const engine = new ExecutionEngineV2();
    expect(engine.getDaysSince2000()).toBeTypeOf("number");
    expect(engine.getCurrentTimePart("minute")).toBeTypeOf("number");
    expect(engine.getUsername()).toBeTypeOf("string");
  });
});

