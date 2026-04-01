# Execution Pipeline v1（统一执行流水线）

本文描述从 **Scene 挂载** 到 **积木执行**、**物理/渲染循环**、**停止清理** 的阶段划分与数据流，并与仓库实现一致。

相关文档：`codegen-contract-v1.md`、`state-binding-v1.md`、`physics-render-bridge-v1.md`、`event-bus-v1.md`。

---

## 流水线阶段

### 阶段 0：初始化（页面/Scene 挂载）

| 动作 | 说明 |
|------|------|
| **React / Scene3D** | 挂载 `<Canvas>`，子组件按需加载：`Lighting`、`GridFloor`、`Player`、`ProjectSprites`、`CameraController`、`ParticlesLayer`、`PhysicsLoop`。 |
| **相机** | `CameraController` 向引擎 `registerCameraControls(api)`，提供轨道/跟随等 API。 |
| **对象与事件注册** | `Player` / `ProjectSprites` 在 `useEffect` 中 `executionEngineV2.registerObject(...)`（引擎 registry + 物理 descriptor）。 |
| **引擎单例** | `executionEngineV2` 在模块加载时构造：**子系统**（变量、物理、相机门面、音频 3D、**RuntimeEventBus**、`wireEventBusV1()`）已就绪；**不在此阶段** `startExecution`（无 Blockly 会话）。 |

### 阶段 1：开始执行（用户点击运行）

| 动作 | 说明 |
|------|------|
| **入口** | UI 调用 `executionEngineV2.executeFromWorkspace(workspace)`（或 `executeCode` 直接跑字符串）。 |
| **Store** | `resetExecution` → `startExecution`（`executionSlice`：运行态、高亮等）。 |
| **引擎** | `state = running`；`abortController = new AbortController()`；`setupEventRuntime(workspace)`：重置 **eventReadModel**、扫描帽子、注册键盘/鼠标/空间轮询、计时器、响度、视频等；`startPollingTimers`、异步 `startPollingLoudness`。 |
| **总线** | 事件监听在引擎构造时已绑定；**stop 时会 `clearAllListeners` 并 `wireEventBusV1()` 重建**（见阶段 4）。 |

### 阶段 2：逐块执行（Codegen → 引擎）

| 动作 | 说明 |
|------|------|
| **注入** | 生成代码中每条语句前 `await __engine__.beforeBlock({ blockId, blockType })`。 |
| **副作用** | `setCurrentBlockId`、断点/暂停/单步、`ExecutionAbortedError`（stop）；业务调用 **`__engine__` / `__player__`** → Store actions、子系统、**`emitRuntime`**（总线 + Read Model）。 |

详见 `codegen-contract-v1.md`。

### 阶段 3：渲染 / 物理循环（与脚本并发）

| 动作 | 说明 |
|------|------|
| **物理** | `PhysicsLoop`：`useFrame((_, dt)) => executionEngineV2.physicsStep(dt)`；内部 **批量 + epsilon** 写回 Store（`physics-render-bridge-v1.md`）。 |
| **渲染** | 组件 **只读** Store selector，更新 Three `mesh`；不在此阶段写业务权威态。 |
| **粒子** | `ParticlesLayer` + Store 粒子状态；`stopExecution` 时 `clearParticles`。 |

### 阶段 4：停止 / 清理（`stopExecution()`）

顺序概览（实现见 `ExecutionEngineV2.stopExecution` + `teardownEventRuntime`）：

| 资源 | 行为 |
|------|------|
| **Abort / 状态** | `abortController.abort()`；`state = stopped`；Store `stopExecution`、`setCurrentBlockId(null)`。 |
| **DOM 监听** | 移除 keydown/keyup/mousedown/mouseup/mousemove。 |
| **interval** | 计时器、响度、空间轮询、视频采样等 `clearInterval`。 |
| **音频（麦克风）** | `MediaStream` track `stop()`；`AudioContext.close()`。 |
| **视频** | 停止 track；清除 `video`/`canvas`；`videoIntervalId` 清除。 |
| **物理** | `physics.enable(false)`，清空 world / bodies。 |
| **相机** | `cameraSystem.stop()`。 |
| **音频 3D** | `stopAllSounds()`、`audio3d.teardown()`。 |
| **粒子** | Store `clearParticles`。 |
| **广播等待** | `clearPendingBroadcastWaits`。 |
| **物理写回缓存** | `lastPhysicsWrittenPos.clear`。 |
| **RuntimeEventBus** | `clearAllListeners()` 后 **`wireEventBusV1()`** 重新注册（下一轮运行可继续用）。 |

---

## 从积木到渲染（序列图）

下列序列图描述 **一次典型「运行绿旗」** 的主路径：Blockly → 引擎 → Store → R3F。

```mermaid
sequenceDiagram
  autonumber
  actor User as 用户
  participant UI as ControlPanel / IDE
  participant Eng as ExecutionEngineV2
  participant CG as Codegen 产物(JS)
  participant Store as Zustand Store
  participant Scene as Scene3D / R3F
  participant Phy as PhysicsLoop

  User->>UI: 点击运行
  UI->>Eng: executeFromWorkspace(workspace)
  Eng->>Store: resetExecution / startExecution
  Eng->>Eng: setupEventRuntime（事件/计时器/侦测等）
  Eng->>Eng: triggerHats（绿旗等）

  loop 每条语句积木
    CG->>Eng: await beforeBlock(blockId, type)
    Eng->>Store: setCurrentBlockId
    CG->>Eng: __engine__ / __player__ API
    Eng->>Store: 写权威态（位置/变量等）
    Eng->>Eng: emitRuntime（总线，可选）
  end

  par 物理与渲染帧
    Phy->>Eng: physicsStep(dt) 每帧
    Eng->>Store: setPlayerPosition / updateProjectSpritesById（批量）
    Store->>Scene: 订阅更新 → mesh 重绘
  end

  User->>UI: 停止
  UI->>Eng: stopExecution()
  Eng->>Eng: abort / teardown / 关物理音视频
  Eng->>Eng: runtimeBus.clearAllListeners + wireEventBusV1
  Eng->>Store: stopExecution / clear block 高亮
```

---

## 与「engine.startExecution()」命名说明

仓库中 **没有** 单独的 `engine.startExecution()` 方法；等价行为是：

- `executeFromWorkspace` / `executeCode` 内调用 **Store 的 `startExecution()`**，并设置引擎 **`state = running`** 与 **`abortController`**。

文档与对外 API 说明时，可将「阶段 1」表述为 **「UI 触发执行 → 引擎进入 running + Store startExecution」**。

---

## 验收对照（stop 后资源）

| 类型 | 已覆盖 |
|------|--------|
| Audio nodes（麦克风 Analyser / Context） | `teardownEventRuntime` |
| Video tracks / interval | `teardownEventRuntime` |
| DOM interval（计时器/响度/空间/视频 tick） | `teardownEventRuntime` |
| Physics bodies / world | `physics.enable(false)` |
| Bus listeners | `clearAllListeners` + `wireEventBusV1` |
| 粒子 | `clearParticles` |
| 相机模式 | `cameraSystem.stop` |
