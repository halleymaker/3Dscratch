## Runtime Facade（运行时门面）— 开发契约

目标：把“积木系统/执行引擎/3D渲染/物理/侦测/音视频/变量/测试”打通成一条可迭代主链路，靠一份稳定的运行时接口（Facade）让 Blockly Codegen 只需调用 `__engine__` / `__player__`。

### 分层与依赖方向（强约束）
- **UI 层（React/Blockly/R3F）**
  - 允许：调用引擎公开 API、读写 zustand actions、加载/保存（XML/示例）
  - 禁止：直接 new 子系统（Physics/Video/Audio/Variables…），禁止直接读写子系统内部状态
- **编译层（Blockly → Codegen）**
  - 允许：把积木编译为对 `__engine__` / `__player__` 的调用
  - 禁止：直接读 store / DOM / Three objects（除非是“工具箱 options”这种 UI-only 行为）
- **运行时层（`ExecutionEngineV2`）**
  - 负责：脚本会话、暂停/断点、事件调度、统一门面（physics/video/audio/variables/sensing）
  - 允许：调用 store actions；持有子系统实例
  - 禁止：依赖 React 组件
- **子系统层（PhysicsManager/VariableSystem/Video processing…）**
  - 允许：纯 TS 类；只通过引擎门面被调用
  - 禁止：依赖 UI；禁止直接读写 store（通过引擎注入 getter/setter）
- **状态层（zustand store）**
  - 单一事实来源：渲染与面板显示都从这里读

### 主链路（端到端数据流）
阶段化说明（含序列图）见 **`docs/execution-pipeline-v1.md`**。

1. UI 点击运行 → `executionEngineV2.executeFromWorkspace(workspace)`
2. 引擎扫描帽子积木、注册事件运行时（键盘/计时器/响度/空间/视频等）
3. Codegen 产生脚本：语句块注入 `await __engine__.beforeBlock(...)`，业务调用只走 `__engine__/__player`
4. 引擎执行脚本 → 写入 store actions（position/rotation/state/currentBlockId…）
5. R3F 组件订阅 store → 渲染更新
6. stop → `stopExecution()` → teardown → 释放 interval/media/physics 等资源

### Facade 接口位置
- **接口定义**：`src/core/runtime/runtimeFacade.ts`
- **实现类**：`src/core/runtime/executionEngineV2.ts`（`ExecutionEngineV2 implements RuntimeFacade`）
- **按模块聚合的门面**（7 组，均委托同一 `executionEngineV2` 实例）：
  - `src/core/RuntimeFacade.ts`（主实现）
  - `src/core/RuntimeFacade.js`（`export * from './RuntimeFacade.ts'`，兼容要求 `.js` 的工具链）

| 模块 | 命名空间 | 职责 |
|------|-----------|------|
| 1 | `execution` | 执行/暂停/停止/单步/断点/clone 脚本、`getExecutionState` 等 |
| 2 | `events` | `broadcast` / `broadcastWait` / `on` / `emit` / `removeListener` |
| 3 | `objects` | `registerObject` / `unregisterObject` / `spriteClicked` / `stageClicked` / 最近点击查询 |
| 4 | `sensing` | 侦测、计时器、用户名、时间、距离、触碰、视频等 |
| 5 | `variables` | 变量与列表 CRUD |
| 6 | `physics` | 物理开关、材质、力、step、raycast |
| 7 | `media` | `registerCameraControls`、`cameraFollow`、`switchView`、粒子与 3D 音效 |

使用示例：`import { runtimeFacade, sensing } from '@/core/RuntimeFacade'` → `sensing.isKeyPressed('a')` 与 `runtimeFacade.engine` 等价于直接调用 `executionEngineV2`。

### 代码生成与注入（统一模板）
- **Codegen ABI v1（必须 await、stop/yield、lint）**：`docs/codegen-contract-v1.md`
- **契约与辅助函数**：`docs/codegen-injection.md`
- **实现**：`src/core/codegen/blockCodegen.ts`（`withTrace` / `playerAwait` / `engineExpr` 等）
- **模式扫描报告**：运行 `npm run analyze:block-codegen` → `docs/generated/block-codegen-patterns.md`

### 开发规则（每新增一个积木都必须满足）
- **定义**：工具箱能拖出来（`blockDefinitions.ts` + `BlocklyWorkspace.tsx`）
- **生成**：codegen 只调用 `__engine__/__player`，不可直接触碰 UI/store/Three
- **运行**：引擎/子系统提供被调用的方法，幂等，可 stop 中断，资源可释放
- **测试**：至少 1 个成功用例 + 1 个失败/降级用例（权限拒绝/上下文缺失/stop 后调用）

### 已实现的系统协同点（对应当前仓库）
- **对象注册（引擎世界）**：`Player.tsx`/`ProjectSprites.tsx` → `executionEngineV2.registerObject(...)`
- **物理 step**：`PhysicsLoop.tsx` 每帧 `executionEngineV2.physicsStep(delta)` 写回 store
- **音视频生命周期**：由引擎在 teardown 中统一释放（麦克风/摄像头/interval）

