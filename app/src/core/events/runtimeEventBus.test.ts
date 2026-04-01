import { describe, expect, it, vi } from "vitest";
import { RuntimeEventBus } from "./runtimeEventBus";
import { RuntimeEventTypes } from "./runtimeEventTypes";

describe("RuntimeEventBus", () => {
  it("emit 在 microtask 中异步派发，同步栈内不执行 handler", async () => {
    const bus = new RuntimeEventBus();
    const fn = vi.fn();
    bus.on(RuntimeEventTypes.INPUT_KEY_DOWN, fn);
    bus.emit({
      type: RuntimeEventTypes.INPUT_KEY_DOWN,
      ts: 1,
      source: "scene",
      payload: { key: "a" },
    });
    expect(fn).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn.mock.calls[0][0].payload).toEqual({ key: "a" });
  });

  it("onAny 会收到任意 type", async () => {
    const bus = new RuntimeEventBus();
    const fn = vi.fn();
    bus.onAny(fn);
    bus.emit({
      type: RuntimeEventTypes.RUNTIME_BROADCAST,
      ts: 2,
      source: "runtime",
      payload: { message: "x" },
    });
    await Promise.resolve();
    expect(fn).toHaveBeenCalledWith(
      expect.objectContaining({ type: RuntimeEventTypes.RUNTIME_BROADCAST })
    );
  });

  it("off 移除监听", async () => {
    const bus = new RuntimeEventBus();
    const fn = vi.fn();
    bus.on(RuntimeEventTypes.SCENE_STAGE_CLICKED, fn);
    bus.off(RuntimeEventTypes.SCENE_STAGE_CLICKED, fn);
    bus.emit({
      type: RuntimeEventTypes.SCENE_STAGE_CLICKED,
      ts: 3,
      source: "scene",
      payload: {},
    });
    await Promise.resolve();
    expect(fn).not.toHaveBeenCalled();
  });
});
