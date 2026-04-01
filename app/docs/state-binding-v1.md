# State & Binding v1（数据流与绑定协议）

本文约定「谁是权威、谁能写、谁能读、写入节奏」，避免物理、渲染、脚本多路同时改同一业务态导致抖动或死循环。

## 1. 权威划分（v1）

| 层级 | 内容 | 说明 |
|------|------|------|
| **权威状态（Zustand Store）** | `project.sprites[*]`、`player`、粒子/特效、`executionState` / `currentBlockId`、以及需在 UI 展示的 runtime 指标 | 唯一持久业务态来源；组件与脚本通过 **actions** 或 **引擎封装方法** 写入，禁止在业务路径上 `.find().mutate` 散落改引用。 |
| **引擎缓存（Engine Cache）** | 事件 Read Model、`objects` / `aliases` 注册表、断点、`runningTasks`、`AbortController`、音频/相机等子系统内部句柄 | 不参与 React 渲染；由 `ExecutionEngineV2` 私有字段持有。 |
| **渲染临时态（Scene local）** | `OrbitControls` ref、Three.js 对象 ref、帧内插值/临时向量 | **禁止**把持久业务逻辑写进 ref；展示用数据一律来自 Store selector。 |

## 2. 写入节奏与单一路径

- **Transform（位置等）**  
  - **脚本 / 生成代码**：只调用 `__engine__.setObjectPosition(key, x, y, z)`（或经 `RuntimeFacade.objects.setObjectPosition`），由引擎写 **Store**，再按需触动物理同步。  
  - **禁止**：在组件或 codegen 中直接 `useStore.getState().updateProjectSpriteById(...)` 作为常规路径（调试除外）。  
- **物理 → Store（当前实现：玩家）**  
  - `PhysicsLoop` 每帧调用 `executionEngineV2.physicsStep(delta)`。  
  - Cannon 步进后通过回调 **`setPlayerPosition`** 写回玩家位置（单帧一次合并写入）。  
  - **多精灵批量**：使用 Store 已有 `updateProjectSpritesById(updates[])` **单次** `set`，避免对多个 id 连续单独 `set`。  
  - **变更阈值 / 降频**：若将来需减少 zustand 通知频率，应在 **引擎层** 对「待写回列表」做 epsilon 或 rAF 合并，**不得**在 Scene 里做；且需注意与「脚本 teleport」刚体同步顺序（见下节）。  
- **脚本 teleport + 物理**  
  - `setObjectPosition` 更新玩家后若物理启用，会置 `pendingPlayerPhysicsSync`，下一帧 `physicsStep` 开头调用 `physics.syncPlayerBodyFromStore()`，使刚体与 Store 一致后再 `world.step`。

## 3. 跨系统绑定示例（必选）

### 示例 1：sprite transform 绑定（物理驱动 → Store → 渲染）

1. **物理 step** 产出玩家位姿 → 引擎在 `physicsStep` 回调中 **`setPlayerPosition`**（权威写入 Store）。  
2. 项目精灵静态体：每步从 `registerObject` 提供的 `getPosition()` 读位姿（内部来自 Store / 与 Store 一致的数据源）。  
3. **Scene** 通过 `useStore((s) => s.player)`、`useStore((s) => s.project.sprites)` **只读** selector 驱动 `<mesh position=…>`，不在此处写 Store。

数据流：`Physics(cannon)` → **Engine** → **Store** → **React/Three 视图**。

### 示例 2：脚本移动 sprite

1. **Codegen** 生成：`await __engine__.setObjectPosition(key, x, y, z)`（不 import Store / Scene）。  
2. **引擎** `setObjectPosition`：解析 `key` → 玩家则 `setPlayerPosition`；否则 `updateProjectSpriteById(id, { position })`。  
3. **物理**：若启用且涉及玩家，则标记 `pendingPlayerPhysicsSync`，下一帧刚体与 Store 对齐；静态精灵由 `physics.step` 前已有的「从 `getPosition` 同步静态体」路径拾取。

数据流：**生成代码** → **Engine API** → **Store** →（下一帧）**Physics body**（若需要）。

### 示例 3：碰撞触发 hat

1. **Physics** 碰撞回调 → `emitRuntime(physics.collision)`（Read Model + 总线）。  
2. **总线监听** → 运行碰撞相关 Hat 脚本。  
3. **脚本** 可能调用 `setVariable` / `setObjectPosition` / 外观 API → **仅通过引擎** 写 Store。  
4. **Scene** 订阅 Store 重绘材质/位置。

数据流：**Physics** → **Event Bus + Engine** → **Store** → **Scene**。

## 4. 依赖边界（无穿透 import）

目标约束（与 `docs/dependency-rules.md` 一致时以仓库规则为准）：

- **子系统**（`core/physics`、`core/audio` 等）：不 import `store`、不 import React、不 import `components/scene`。  
- **Scene**：可 import `executionEngineV2` 做 **注册/点击/驱动循环**，不 import `physicsManager` 或 cannon 类型。  
- **Codegen / block 生成代码**：只通过 `__engine__` / `RuntimeFacade` 字符串 API，**不** import `store` 与 Scene。

## 5. 相关 API 与源码

- `ExecutionEngineV2.setObjectPosition`、`physicsStep`、`pendingPlayerPhysicsSync`  
- `PhysicsManager.syncPlayerBodyFromStore` / `syncBodyFromStoreKey`  
- Store：`updateProjectSpritesById`、`setPlayerPosition`  
- `docs/event-bus-v1.md`（事件侧权威与 Read Model）  
- `docs/physics-render-bridge-v1.md`（物理步进、批量写回 epsilon、单源 `useFrame`）
