import { describe, expect, it, vi } from "vitest";
import { CameraSystem } from "./cameraSystem";

describe("CameraSystem", () => {
  it("disables controls in follow modes and moves camera", () => {
    vi.useFakeTimers();

    const positions = new Map<string, { x: number; y: number; z: number }>();
    positions.set("target-1", { x: 1, y: 2, z: 3 });

    const calls: Array<{ name: string; args: unknown[] }> = [];
    const api = {
      setControlsEnabled: (v: boolean) => calls.push({ name: "controls", args: [v] }),
      setTarget: (t: any) => calls.push({ name: "target", args: [t] }),
      setPosition: (p: any) => calls.push({ name: "pos", args: [p] }),
      lookAt: (t: any) => calls.push({ name: "look", args: [t] }),
      reset: () => calls.push({ name: "reset", args: [] }),
    };

    const cs = new CameraSystem({
      resolveObjectPosition: (k) => positions.get(String(k)) ?? null,
    });

    cs.registerControls(api);
    cs.switchView("tp");
    cs.cameraFollow("target-1");

    // 至少 tick 一次
    vi.advanceTimersByTime(20);

    expect(calls.some((c) => c.name === "controls" && c.args[0] === false)).toBe(true);
    expect(calls.some((c) => c.name === "pos")).toBe(true);
    expect(calls.some((c) => c.name === "target")).toBe(true);

    cs.switchView("orbit");
    expect(calls.some((c) => c.name === "controls" && c.args[0] === true)).toBe(true);

    vi.useRealTimers();
  });
});

