import { describe, expect, it, vi, beforeEach } from "vitest";

const setRuntimeAsk = vi.fn();

vi.mock("@/store/useStore", () => ({
  useStore: {
    getState: () => ({
      setRuntimeAsk,
      stopExecution: vi.fn(),
      setCurrentBlockId: vi.fn(),
      clearPlayerBubble: vi.fn(),
      player: { name: "角色1", position: { x: 0, y: 0, z: 0 } },
    }),
  },
}));

vi.mock("./executionEngine", () => ({
  __getPlayerController: () => ({}),
}));

import { ExecutionEngineV2 } from "./executionEngineV2";

describe("ExecutionEngineV2 — 询问覆盖层", () => {
  beforeEach(() => {
    setRuntimeAsk.mockClear();
  });

  it("askAndWait 打开覆盖层，finishRuntimeAsk 写入回答", async () => {
    const engine = new ExecutionEngineV2();
    const p = engine.askAndWait("提示文案");
    expect(setRuntimeAsk).toHaveBeenCalledWith({ question: "提示文案" });
    engine.finishRuntimeAsk("ok");
    await p;
    expect(engine.getAnswer()).toBe("ok");
    expect(setRuntimeAsk).toHaveBeenLastCalledWith(null);
  });

  it("stopExecution 取消未完成的询问", async () => {
    const engine = new ExecutionEngineV2();
    engine.state = "running";
    const p = engine.askAndWait("?");
    engine.stopExecution();
    await p;
    expect(engine.getAnswer()).toBe("");
  });
});
