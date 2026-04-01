# Codegen Contract v1（积木 → 引擎 ABI）

目标：让「积木生成代码」对运行时而言是**稳定 ABI**：调用签名、异步语义、running/stop 行为可预测；新积木作者**只读 Runtime Facade 与本篇**即可实现，无需猜测 Store/Scene。

## 1. 唯一入口

| 注入名 | 含义 | 约束 |
|--------|------|------|
| `__engine__` | `ExecutionEngineV2` 实例 | **所有**侦测/变量/物理/广播/会话控制必须通过它 |
| `__player__` | Legacy `PlayerController` | **仅**运动/造型/说/等待等角色动画 API；不直接碰 Store |

执行时由 `new Function('__player', '__engine__', code)` 注入（见 `ExecutionEngineV2.runScriptCode`）。

**禁止**：生成代码中出现 `useStore`、`fetch`、直接 `import` 项目模块、访问 `window` 上的未文档化全局。

**例外（仅积木定义文件，非生成代码）**：`blockDefinitions.ts` 中工具箱下拉可 `useStore.getState()` 读取精灵列表（`getSpriteNameOptions`），**不得**用于生成字符串内的运行逻辑。

## 2. 语句块追踪与 `beforeBlock`

每个**语句积木**必须通过 `withTrace` 生成：

```text
await __engine__.beforeBlock({ blockId: '<blocklyId>', blockType: '<blockType>' });
<语句体>
```

作用：

- 更新 **Store** 中 `currentBlockId`（高亮）
- 支持断点 / 暂停 / 单步
- **Stop 检测**：若已 `stopped` / `error` / `AbortSignal` 已 abort，抛出 **`ExecutionAbortedError`**（见下）

## 3. Stop / Abort 语义（统一）

- **`__engine__.shouldAbort(): boolean`**  
  `state` 为 `stopped` 或 `error`，或本会话的 `AbortSignal` 已触发。

- **`await __engine__.yield()`**  
  协作式让出；若 `shouldAbort()` 为真则抛出 **`ExecutionAbortedError`**。  
  **长循环**（`重复`、`重复直到`、`等待直到`、`重复执行 n 次`）生成器已在循环头注入 `await __engine__.yield()`（见 `blockCodegen.engineYield`）。

- **`await __engine__.beforeBlock(...)`**  
  进入语句前同样检测；停止时抛出 **`ExecutionAbortedError`**（消息默认 `"Execution stopped"`）。

- **`stopExecution()`**（用户点停止）  
  设置 `state = stopped`、对 `AbortController` 调用 `abort()`、清空 `currentBlockId` 等。

**识别错误**：

```typescript
import { ExecutionAbortedError } from "@/core/runtime/executionEngineV2";
// catch (e) { if (e instanceof ExecutionAbortedError) ... }
```

**Promise 行为**：stop 后正在执行的 `async` 链会因 `beforeBlock`/`yield` 抛错而**拒绝**当前 `executeCode`/`runHatScript` 返回的 Promise；引擎将 `ExecutionResult.ok === false`，**不保证**所有 `await` 的第三方 Promise（如未接入 abort 的 API）立刻结束。

## 4. 必须 `await` 的方法（与 stop）

以下为**生成代码中应使用 `await`** 的典型调用（与 `__player__` / `__engine__` 对齐）。若未 `await`，顺序与停止语义会错。

### `__player__`（异步）

| 方法 | 说明 | stop 时 |
|------|------|--------|
| `moveForward` / `moveBackward` / `moveIn3D` 等 | 位移动画 + 内部 `wait` | `isStopping()` 早退，可能静默结束 |
| `turnLeft` / `turnRight` | 旋转动画 | 同上 |
| `jump` | 跳跃动画 | 同上 |
| `say` / `think` | 气泡时长 | 同上 |
| `wait(seconds)` | 延时 | 同上 |
| `askAndWait`（若经 player 封装） | 询问 | 依赖实现 |

### `__engine__`（异步）

| 方法 | 说明 | stop 时 |
|------|------|--------|
| `beforeBlock` | 每语句入口 | 抛 `ExecutionAbortedError` |
| `yield` | 循环协作式让出 | 抛 `ExecutionAbortedError` |
| `broadcastWait` | 等待广播脚本 | 广播 hat 仍受 `running` 约束；会话 stop 后不再派发新 hat |
| `executeFromWorkspace` / `executeCode` | 会话入口 | `stopExecution` 中止 |

同步示例：`broadcast`、`setVariable`、`enablePhysics` 等 — 仍可能在下一行 `beforeBlock` 处被拦。

### 权限 / 设备（可能未 resolve 到「完成」）

- 麦克风/摄像头（响度、视频）首次可能阻塞在权限；stop 后 teardown 释放流，相关 Promise 行为依赖浏览器实现，**须在文档与测试中标注「尽力中断」**。

## 5. 错误归因（积木 ↔ 异常）

- **当前积木**：`beforeBlock` 内调用 `setCurrentBlockId(info.blockId)`；异常时 Store 中仍可能保留最后一次成功的 blockId。
- **执行结果**：`executeCode` 失败时 `emit('error', error)`，Store 可进入 `executionError` 态（见 `setExecutionError`）。
- **建议**：在 IDE 中展示 `error` 与最后一次 `currentBlockId` 联合排错（已有数据流，无需新 API）。

## 6. Lint 约束（仓库）

- **`src/core/codegen/**`**：禁止 `import` `@/store/**`、`@/components/**`（见根目录 `eslint.config.js`）。
- **`blockDefinitions.ts`**：允许 `useStore` **仅**用于 `getSpriteNameOptions`；生成字符串内不得出现 `useStore` / `getState`。

## 7. 相关文档与源码

- `docs/runtime-facade.md` — 分层与 Facade 模块
- `docs/codegen-injection.md` — `withTrace` / `playerAwait` / `engineAwait`
- `src/core/codegen/blockCodegen.ts` — `engineYield` 等
- `src/core/runtime/runtimeFacade.ts` — 接口契约
- `src/core/RuntimeFacade.ts` — `runtimeFacade.execution` 聚合
