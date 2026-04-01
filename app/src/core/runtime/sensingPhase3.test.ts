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
    player: { name: "角色1" },
  };
  return {
    useStore: { getState: () => state },
  };
});

vi.mock("./executionEngine", () => {
  return {
    __getPlayerController: () => ({ __mockPlayer: true }),
  };
});

describe("Phase3 sensing core (engine helpers)", () => {
  it("askAndWait sets answer via prompt", async () => {
    const engine = new ExecutionEngineV2();
    const spy = vi.spyOn(window, "prompt").mockReturnValue("ok");
    await engine.askAndWait("q");
    expect(engine.getAnswer()).toBe("ok");
    spy.mockRestore();
  });

  it("key/mouse state updates from events", async () => {
    const engine = new ExecutionEngineV2();
    // 通过 executeFromWorkspace 启动 runtime，注册监听器
    const ws = { getTopBlocks: () => [] } as unknown as import("blockly").Workspace;
    await engine.executeFromWorkspace(ws);

    expect(engine.isKeyPressed("space")).toBe(false);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    expect(engine.isKeyPressed("space")).toBe(true);
    expect(engine.isKeyPressed("any")).toBe(true);
    window.dispatchEvent(new KeyboardEvent("keyup", { key: " " }));
    expect(engine.isKeyPressed("space")).toBe(false);

    expect(engine.isMouseDown()).toBe(false);
    window.dispatchEvent(new MouseEvent("mousedown", { clientX: 10, clientY: 20 }));
    expect(engine.isMouseDown()).toBe(true);
    expect(engine.getMouseX()).toBe(10);
    expect(engine.getMouseY()).toBe(20);
    window.dispatchEvent(new MouseEvent("mouseup", { clientX: 11, clientY: 21 }));
    expect(engine.isMouseDown()).toBe(false);
    expect(engine.getMouseX()).toBe(11);
    expect(engine.getMouseY()).toBe(21);

    // variables/list helpers
    engine.setVariable("v", 1);
    engine.changeVariable("v", 2);
    expect(engine.getVariable("v")).toBe(3);
    engine.createList("L");
    engine.addToList("L", "x");
    expect(engine.getListLength("L")).toBe(1);
    expect(engine.getListItem("L", 1)).toBe("x");
    expect(engine.listContains("L", "x")).toBe(true);
    engine.replaceListItem("L", 1, "y");
    expect(engine.getListItem("L", 1)).toBe("y");
    engine.insertListItem("L", 1, "z");
    expect(engine.getListItem("L", 1)).toBe("z");
    engine.deleteListItem("L", 2);
    expect(engine.getListLength("L")).toBe(1);

    // timer reset
    engine.resetTimer();
    expect(engine.getTimerSeconds()).toBeGreaterThanOrEqual(0);

    // loudness getter exists (may be 0 in tests)
    expect(engine.getLoudness()).toBeTypeOf("number");

    engine.stopExecution();
  });
});

