# Event Bus v1（运行时事件总线）

## 统一信封 `RuntimeEventEnvelope`

- `type`：事件类型字符串（见 `RuntimeEventTypes`）
- `ts`：`Date.now()` 毫秒时间戳
- `source`：`scene` | `engine` | `physics` | `audio` | `runtime` | `video`
- `payload`：按类型区分的载荷
- `meta`（可选）：`runId` / `threadId` / `spriteKey` / `blockId` / `broadcastWaitId`（与 `broadcastWait` 配对），用于调试与追踪

## 总线行为

- `RuntimeEventBus.emit`：同步调用方立即返回；监听者在**下一个 microtask** 中按顺序执行（先该 `type` 的监听者，再 `onAny`）。
- 引擎使用 `emitRuntime`：**先** `applyEnvelopeToReadModel` 同步更新只读快照，**再** `runtimeBus.emit`，保证 Sensing 在同一次用户输入周期内即可读到最新 `eventReadModel`。

## `stopExecution()` 语义

- 状态变为 `stopped` 后，总线上已注册的 Hat 派发逻辑在 `handleRuntimeBroadcast` 等处通过 `if (this.state !== 'running')` **不再执行广播帽子**（其它类型同理）。
- **广播**：`broadcastWait` 只 `emitRuntime(runtime.broadcast)`，并在 `meta.broadcastWaitId` 上挂起 Promise；`RUNTIME_BROADCAST` 监听器内 `await Promise.all(广播帽子)`，结束后 resolve，从而保持「等待广播脚本跑完」语义。`teardownEventRuntime` / 停止时会 `clearPendingBroadcastWaits()`，避免挂起。
- `stopExecution` 会 `teardownEventRuntime()`，DOM 上的键盘/鼠标等监听被移除，**停止后不再接收新的按键事件**（因此 `pressedKeys` 不会在停止后继续随按键变化；若需「停止后仍缓存输入」需后续单独保留全局输入层）。
- 每次 `setupEventRuntime`（新一次运行会话）会 `createEventReadModel()` 重置 Sensing 快照。

## 与旧 `engine.emit('spriteClicked' | 'collision' | …)` 的关系

- 保留原有 `this.emit(...)` 字符串事件，供 UI / 调试订阅；**帽子脚本触发**以总线监听为准。

## 相关源码

- `src/core/events/runtimeEventTypes.ts`
- `src/core/events/runtimeEventBus.ts`
- `src/core/events/eventReadModel.ts`
- `src/core/runtime/executionEngineV2.ts`（`emitRuntime`、`getEventReadModel`、`wireEventBusV1`）
