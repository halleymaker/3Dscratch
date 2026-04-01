import { describe, expect, it, vi } from "vitest";

vi.mock("blockly/javascript", () => {
  const javascriptGenerator = {
    blockToCode: vi.fn((block: unknown) => {
      const b = block as { __code?: string };
      return (
        b.__code ??
        `await __engine__.beforeBlock({ blockId: "gen", blockType: "generated" });\n`
      );
    }),
    valueToCode: vi.fn((block: unknown, inputName: string) => {
      const b = block as { __valueCodes?: Record<string, string> };
      return b.__valueCodes?.[inputName] ?? "";
    }),
  };
  return {
    javascriptGenerator,
    Order: { NONE: 0 },
  };
});

vi.mock("./executionEngine", () => {
  return {
    __getPlayerController: () => ({ __mockPlayer: true }),
  };
});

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
    useStore: {
      getState: () => state,
    },
  };
});

import { ExecutionAbortedError, ExecutionEngineV2 } from "./executionEngineV2";
import { javascriptGenerator } from "blockly/javascript";

async function waitUntil(fn: () => boolean, timeoutMs = 1000): Promise<void> {
  const start = Date.now();
  while (!fn()) {
    if (Date.now() - start > timeoutMs) {
      throw new Error("waitUntil timeout");
    }
    await new Promise((r) => setTimeout(r, 0));
  }
}

describe("ExecutionEngineV2 - 断点/暂停/单步", () => {
  it("beforeBlock 会递增行号、更新当前 blockId，并触发断点暂停", async () => {
    const engine = new ExecutionEngineV2();
    engine.setBreakpoint(1);

    const paused = vi.fn();
    const before = vi.fn();
    engine.on("paused", paused);
    engine.on("beforeBlock", before);

    expect((engine as unknown as { breakpoints: Set<number> }).breakpoints.has(1)).toBe(true);

    const code = `
      await __engine__.beforeBlock({ blockId: "a", blockType: "t" });
      await __engine__.beforeBlock({ blockId: "b", blockType: "t" });
    `;

    const p = engine.executeCode(code);

    // 等待进入暂停（由断点触发）
    await waitUntil(() => engine.getExecutionState() === "paused");
    expect(engine.getExecutionState()).toBe("paused");
    expect(engine.getCurrentLine()).toBe(1);
    expect(paused).toHaveBeenCalledTimes(1);
    expect(before).toHaveBeenCalledTimes(1);

    engine.resumeExecution();
    const res = await p;
    expect(res.ok).toBe(true);
    expect(engine.getExecutionState()).toBe("idle");
    expect(engine.getCurrentLine()).toBe(2);
  });

  it("stepInto 在暂停态下只放行 1 步，并在下一次 beforeBlock 再次暂停", async () => {
    const engine = new ExecutionEngineV2();
    engine.setBreakpoint(1); // 让第一步进入暂停

    const code = `
      await __engine__.beforeBlock({ blockId: "a", blockType: "t" });
      await __engine__.beforeBlock({ blockId: "b", blockType: "t" });
      await __engine__.beforeBlock({ blockId: "c", blockType: "t" });
    `;

    const pausedLines: number[] = [];
    engine.on("paused", () => pausedLines.push(engine.getCurrentLine()));

    const p = engine.executeCode(code);

    // 等待首次暂停（line=1）
    await waitUntil(() => pausedLines.length >= 1 && engine.getExecutionState() === "paused", 2000);
    expect(engine.getExecutionState()).toBe("paused");
    expect(engine.getCurrentLine()).toBe(1);

    // 单步放行 1 步：由于 stepInto 发生在“第 1 行 beforeBlock 的暂停点”内部，
    // 恢复后会先完成第 1 行 beforeBlock（并消耗 stepsToRun），因此下一次进入 beforeBlock 时会在 line=2 暂停。
    await engine.stepInto();

    // 第 2 次暂停：进入 line=2 的 beforeBlock
    await waitUntil(() => pausedLines.length >= 2 && engine.getExecutionState() === "paused", 2000);
    expect(engine.getCurrentLine()).toBe(2);

    // 继续运行：由于 stepMode 仍启用，下一次进入 beforeBlock（line=3）还会再次暂停
    engine.resumeExecution();

    await waitUntil(() => pausedLines.length >= 3 && engine.getExecutionState() === "paused", 2000);
    expect(engine.getCurrentLine()).toBe(3);

    engine.resumeExecution();
    const res = await p;
    expect(res.ok).toBe(true);
    expect(pausedLines[0]).toBe(1);
    expect(pausedLines[1]).toBe(2);
    expect(pausedLines[2]).toBe(3);
  });

  it("stopExecution 会进入 stopped，并中断后续 beforeBlock", async () => {
    const engine = new ExecutionEngineV2();

    const code = `
      await __engine__.beforeBlock({ blockId: "a", blockType: "t" });
      __engine__.stopExecution();
      await __engine__.beforeBlock({ blockId: "b", blockType: "t" });
    `;

    const res = await engine.executeCode(code);
    expect(res.ok).toBe(false);
    expect(engine.getExecutionState()).toBe("stopped");
    expect(res.error).toBeInstanceOf(ExecutionAbortedError);
  });

  it("yield 在 stop 后抛出 ExecutionAbortedError", async () => {
    const engine = new ExecutionEngineV2();
    const code = `
      __engine__.stopExecution();
      await __engine__.yield();
    `;
    const res = await engine.executeCode(code);
    expect(res.ok).toBe(false);
    expect(res.error).toBeInstanceOf(ExecutionAbortedError);
  });

  it("shouldAbort 在 stop 后为 true", async () => {
    const engine = new ExecutionEngineV2();
    const code = `
      __engine__.stopExecution();
      if (!__engine__.shouldAbort()) throw new Error('expected abort');
    `;
    const res = await engine.executeCode(code);
    expect(res.ok).toBe(true);
  });
});

describe("ExecutionEngineV2 - 事件系统/定时器/空间事件（覆盖率）", () => {
  type FakeBlock = {
    id: string;
    type: string;
    __code?: string;
    __valueCodes?: Record<string, string>;
    getNextBlock: () => FakeBlock | null;
    getFieldValue: (name: string) => unknown;
    getInputTargetBlock: (name: string) => FakeBlock | null;
  };

  function hat(
    type: string,
    opts?: {
      id?: string;
      nextCode?: string;
      fields?: Record<string, unknown>;
      inputs?: Record<string, FakeBlock>;
      valueCodes?: Record<string, string>;
    },
  ): FakeBlock {
    const next: FakeBlock | null = opts?.nextCode
      ? ({
          id: `${opts?.id ?? type}-next`,
          type: "next",
          __code: opts.nextCode,
          getNextBlock: () => null,
          getFieldValue: () => null,
          getInputTargetBlock: () => null,
        } as FakeBlock)
      : null;

    return {
      id: opts?.id ?? `${type}-hat`,
      type,
      __valueCodes: opts?.valueCodes,
      getNextBlock: () => next,
      getFieldValue: (name: string) => opts?.fields?.[name],
      getInputTargetBlock: (name: string) => opts?.inputs?.[name] ?? null,
    };
  }

  it("executeFromWorkspace 可注册并触发：绿旗/键盘/广播/点击/计时器/距离", async () => {
    vi.useFakeTimers();
    try {
      // 让响度逻辑走到 catch 分支（避免真实麦克风）
      const mediaDevices = {
        getUserMedia: vi.fn(async () => {
          throw new Error("no mic");
        }),
      };
      (globalThis.navigator as unknown as { mediaDevices: unknown }).mediaDevices = mediaDevices;

      const engine = new ExecutionEngineV2();

      // 注册对象：玩家与目标
      engine.registerObject("角色1", () => ({ x: 0, y: 0, z: 0 }), {
        getRadius: () => 1,
        getHalfExtents: () => ({ x: 1, y: 1, z: 1 }),
      });
      engine.registerObject("目标1", () => ({ x: 0.5, y: 0, z: 0 }), {
        getRadius: () => 1,
        getHalfExtents: () => ({ x: 1, y: 1, z: 1 }),
      });

      const beforeLines: number[] = [];
      engine.on("beforeBlock", (d) => {
        const line = (d as { line?: number } | undefined)?.line;
        if (typeof line === "number") beforeLines.push(line);
      });

      const warnings: unknown[] = [];
      engine.on("warning", (d) => warnings.push(d));

      // 各类帽子：都生成一条 beforeBlock，便于统计触发次数
      const hats: FakeBlock[] = [
        hat("event_whenflagclicked", {
          id: "flag",
          nextCode: `await __engine__.beforeBlock({ blockId: "flag", blockType: "event_whenflagclicked" });\n`,
        }),
        hat("event_whenkeypressed", {
          id: "key",
          fields: { KEY_OPTION: "space" },
          nextCode: `await __engine__.beforeBlock({ blockId: "key", blockType: "event_whenkeypressed" });\n`,
        }),
        hat("event_whenkeypressed", {
          id: "anyKey",
          fields: { KEY_OPTION: "any" },
          nextCode: `await __engine__.beforeBlock({ blockId: "anyKey", blockType: "event_whenkeypressed" });\n`,
        }),
        hat("event_whenkeypressed", {
          id: "upKey",
          fields: { KEY_OPTION: "up" },
          nextCode: `await __engine__.beforeBlock({ blockId: "upKey", blockType: "event_whenkeypressed" });\n`,
        }),
        hat("event_whenbroadcastreceived", {
          id: "bc",
          fields: { BROADCAST_OPTION: "message1" },
          nextCode: `await __engine__.beforeBlock({ blockId: "bc", blockType: "event_whenbroadcastreceived" });\n`,
        }),
        hat("event_whenthisspriteclicked", {
          id: "click",
          nextCode: `await __engine__.beforeBlock({ blockId: "click", blockType: "event_whenthisspriteclicked" });\n`,
        }),
        hat("event_whenstageclicked", {
          id: "stage",
          nextCode: `await __engine__.beforeBlock({ blockId: "stage", blockType: "event_whenstageclicked" });\n`,
        }),
        hat("event_whentimer", {
          id: "timer",
          inputs: {
            VALUE: ({
              id: "num",
              type: "math_number",
              getNextBlock: () => null,
              getFieldValue: (n: string) => (n === "NUM" ? "0" : null),
              getInputTargetBlock: () => null,
            } as FakeBlock),
          },
          nextCode: `await __engine__.beforeBlock({ blockId: "timer", blockType: "event_whentimer" });\n`,
        }),
        hat("event_whengreaterthan", {
          id: "loud",
          fields: { WHENGREATERTHANMENU: "LOUDNESS" },
          inputs: {
            VALUE: ({
              id: "num2",
              type: "math_number",
              getNextBlock: () => null,
              getFieldValue: (n: string) => (n === "NUM" ? "1" : null),
              getInputTargetBlock: () => null,
            } as FakeBlock),
          },
          nextCode: `await __engine__.beforeBlock({ blockId: "loud", blockType: "event_whengreaterthan" });\n`,
        }),
        hat("event_when_distance", {
          id: "dist",
          valueCodes: { TARGET: `"目标1"`, DISTANCE: `2` },
          nextCode: `await __engine__.beforeBlock({ blockId: "dist", blockType: "event_when_distance" });\n`,
        }),
        hat("control_start_as_clone", {
          id: "clone",
          nextCode: `await __engine__.beforeBlock({ blockId: "clone", blockType: "control_start_as_clone" });\n`,
        }),
      ];

      const workspace = {
        getTopBlocks: () => hats,
      } as unknown as { getTopBlocks: (ordered: boolean) => FakeBlock[] };

      await engine.executeFromWorkspace(workspace as unknown as import("blockly").Workspace);

      // 绿旗会立刻触发一次
      expect(beforeLines.length).toBeGreaterThanOrEqual(1);

      // 键盘触发
      window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
      await vi.runOnlyPendingTimersAsync();

      // 广播触发
      await engine.broadcastWait("message1");
      // 无处理器：直接返回（分支覆盖）
      await engine.broadcastWait("message2");

      // 点击触发
      engine.spriteClicked("角色1");
      engine.stageClicked();

      // 计时器：推进到下一轮 interval
      // 用 mock 的 performance.now 让 t > seconds 分支必然命中（覆盖 624-626）
      (engine as unknown as { timerStartMs?: number }).timerStartMs = 0;
      const nowSpy = vi.spyOn(performance, "now").mockReturnValue(2000);
      await vi.advanceTimersByTimeAsync(60);
      nowSpy.mockRestore();

      // 空间距离：推进 interval 检测
      await vi.advanceTimersByTimeAsync(60);

      // 克隆启动：手动触发
      await engine.runCloneStartScripts();

      // 触发次数应明显 > 1（覆盖多个帽子路径）
      expect(beforeLines.length).toBeGreaterThanOrEqual(6);

      // 响度不可用会发 warning
      expect(warnings.some((w) => (w as { type?: string } | undefined)?.type === "mic")).toBe(true);

      engine.stopExecution();
    } finally {
      vi.useRealTimers();
    }
  });

  it("分支：getInputExpr 代码生成异常时走 fallback", async () => {
    vi.useFakeTimers();
    try {
      const engine = new ExecutionEngineV2();
      engine.registerObject("角色1", () => ({ x: 0, y: 0, z: 0 }), { getRadius: () => 1 });
      engine.registerObject("目标1", () => ({ x: 0.5, y: 0, z: 0 }), { getRadius: () => 1 });

      const h = hat("event_when_distance", {
        id: "distFallback",
        nextCode: `await __engine__.beforeBlock({ blockId: "distFallback", blockType: "event_when_distance" });\n`,
      });

      // 让 valueToCode 抛错，覆盖 getInputExpr 的 catch 分支
      vi.mocked(javascriptGenerator.valueToCode).mockImplementationOnce(() => {
        throw new Error("generator failed");
      });

      const workspace = {
        getTopBlocks: () => [h],
      } as unknown as { getTopBlocks: (ordered: boolean) => FakeBlock[] };

      await engine.executeFromWorkspace(workspace as unknown as import("blockly").Workspace);

      // 推进一次空间检测，确保脚本能触发（使用默认 fallback: 目标1 / distance=1）
      await vi.advanceTimersByTimeAsync(80);

      engine.stopExecution();
    } finally {
      vi.useRealTimers();
    }
  });

  it("补齐分支：spriteClicked 过滤、接近/碰撞（AABB 与球体回退）、getTimerSeconds=0", async () => {
    vi.useFakeTimers();
    try {
      const engine = new ExecutionEngineV2();

      // timerStartMs 未初始化时应返回 0
      expect(engine.getTimerSeconds()).toBe(0);

      // 对象：玩家、AABB 目标、球体目标
      engine.registerObject("角色1", () => ({ x: 0, y: 0, z: 0 }), {
        getRadius: () => 1,
        getHalfExtents: () => ({ x: 1, y: 1, z: 1 }),
      });
      engine.registerObject("目标AABB", () => ({ x: 0.5, y: 0, z: 0 }), {
        getRadius: () => 1,
        getHalfExtents: () => ({ x: 1, y: 1, z: 1 }),
      });
      engine.registerObject("目标球体", () => ({ x: 0.5, y: 0, z: 0 }), {
        getRadius: () => 1,
      });

      const beforeIds: string[] = [];
      engine.on("beforeBlock", (d) => {
        const id = (d as { blockId?: string } | undefined)?.blockId;
        if (id) beforeIds.push(id);
      });

      const hats: FakeBlock[] = [
        hat("event_whenthisspriteclicked", {
          id: "click2",
          nextCode: `await __engine__.beforeBlock({ blockId: "click2", blockType: "event_whenthisspriteclicked" });\n`,
        }),
        hat("event_when_proximity", {
          id: "prox",
          valueCodes: { TARGET: `"目标AABB"`, DISTANCE: `2` },
          nextCode: `await __engine__.beforeBlock({ blockId: "prox", blockType: "event_when_proximity" });\n`,
        }),
        // 距离表达式非法：覆盖 evalNumber catch -> NaN 分支（557-558）
        hat("event_when_distance", {
          id: "distBad",
          valueCodes: { TARGET: `bad_target_expr(`, DISTANCE: `not_a_number(` },
          nextCode: `await __engine__.beforeBlock({ blockId: "distBad", blockType: "event_when_distance" });\n`,
        }),
        hat("event_when_collision", {
          id: "colA",
          valueCodes: { TARGET: `"目标AABB"` },
          nextCode: `await __engine__.beforeBlock({ blockId: "colA", blockType: "event_when_collision" });\n`,
        }),
        hat("event_when_collision", {
          id: "colS",
          valueCodes: { TARGET: `"目标球体"` },
          nextCode: `await __engine__.beforeBlock({ blockId: "colS", blockType: "event_when_collision" });\n`,
        }),
      ];

      const workspace = {
        getTopBlocks: () => hats,
      } as unknown as { getTopBlocks: (ordered: boolean) => FakeBlock[] };

      await engine.executeFromWorkspace(workspace as unknown as import("blockly").Workspace);

      // spriteClicked：非玩家名称应被过滤（不触发脚本）
      engine.spriteClicked("不是玩家");
      await vi.runOnlyPendingTimersAsync();
      expect(beforeIds).not.toContain("click2");

      // 玩家点击应触发
      engine.spriteClicked("角色1");

      // 空间轮询触发：接近/碰撞（AABB 与球体回退）
      await vi.advanceTimersByTimeAsync(80);

      // 至少应触发这些脚本（顺序不强约束）
      expect(beforeIds).toContain("click2");
      expect(beforeIds).toContain("prox");
      expect(beforeIds).toContain("colA");
      expect(beforeIds).toContain("colS");
      // distBad 由于表达式非法不会触发脚本，但会走到 evalNumber catch 分支

      engine.stopExecution();
    } finally {
      vi.useRealTimers();
    }
  });

  it("补齐分支：响度阈值成功路径（AudioContext mock）", async () => {
    vi.useFakeTimers();
    try {
      const engine = new ExecutionEngineV2();

      // mock getUserMedia 成功
      const stop = vi.fn();
      const stream = { getTracks: () => [{ stop }] };
      const mediaDevices = { getUserMedia: vi.fn(async () => stream) };
      (globalThis.navigator as unknown as { mediaDevices: unknown }).mediaDevices = mediaDevices;

      // mock AudioContext / Analyser
      const analyser = {
        fftSize: 0,
        getByteTimeDomainData: (arr: Uint8Array) => {
          // 制造较大的 RMS，使 loudness > threshold
          for (let i = 0; i < arr.length; i++) arr[i] = i % 2 === 0 ? 255 : 0;
        },
      };
      const connect = vi.fn();
      const close = vi.fn(async () => undefined);
      const audioContext = {
        createMediaStreamSource: () => ({ connect }),
        createAnalyser: () => analyser,
        close,
      };
      (window as unknown as { AudioContext?: unknown }).AudioContext = function AudioContextMock() {
        return audioContext;
      } as unknown as typeof AudioContext;

      const beforeIds: string[] = [];
      engine.on("beforeBlock", (d) => {
        const id = (d as { blockId?: string } | undefined)?.blockId;
        if (id) beforeIds.push(id);
      });

      const hats: FakeBlock[] = [
        hat("event_whengreaterthan", {
          id: "loudOk",
          fields: { WHENGREATERTHANMENU: "LOUDNESS" },
          inputs: {
            VALUE: ({
              id: "num3",
              type: "math_number",
              getNextBlock: () => null,
              getFieldValue: (n: string) => (n === "NUM" ? "1" : null),
              getInputTargetBlock: () => null,
            } as FakeBlock),
          },
          nextCode: `await __engine__.beforeBlock({ blockId: "loudOk", blockType: "event_whengreaterthan" });\n`,
        }),
      ];

      const workspace = {
        getTopBlocks: () => hats,
      } as unknown as { getTopBlocks: (ordered: boolean) => FakeBlock[] };

      await engine.executeFromWorkspace(workspace as unknown as import("blockly").Workspace);

      // 推进 interval：触发一次响度检测并命中阈值
      await vi.advanceTimersByTimeAsync(80);
      expect(beforeIds).toContain("loudOk");

      engine.stopExecution();
      expect(stop).toHaveBeenCalled();
      expect(close).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("补齐分支：startPollingTimers 命中 t > seconds", async () => {
    vi.useFakeTimers();
    try {
      const engine = new ExecutionEngineV2();

      // 伪造运行态与计时器
      (engine as unknown as { state: string }).state = "running";
      (engine as unknown as { timerStartMs: number }).timerStartMs = 0;
      // 直接覆盖 getTimerSeconds，避免 performance.now 在假定时器下的不确定性
      (engine as unknown as { getTimerSeconds: () => number }).getTimerSeconds = () => 1;
      (engine as unknown as { timerThresholdHandlers: Array<{ hatId: string; seconds: number }> }).timerThresholdHandlers =
        [{ hatId: "t1", seconds: 0 }];
      (engine as unknown as { scripts: Map<string, string> }).scripts.set(
        "t1",
        `await __engine__.beforeBlock({ blockId: "t1", blockType: "event_whentimer" });\n`,
      );

      const beforeIds: string[] = [];
      engine.on("beforeBlock", (d) => {
        const id = (d as { blockId?: string } | undefined)?.blockId;
        if (id) beforeIds.push(id);
      });

      (engine as unknown as { startPollingTimers: () => void }).startPollingTimers();
      await vi.advanceTimersByTimeAsync(60);

      expect(beforeIds).toContain("t1");

      engine.stopExecution();
    } finally {
      vi.useRealTimers();
    }
  });
});

