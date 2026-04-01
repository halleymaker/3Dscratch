# Physics ↔ Render Bridge v1

在「多 body + 碰撞事件」与 Three 场景之间建立**单源驱动、批量写回、可文档化的优先级**，使位姿变化在视觉上稳定、可预测。

## 1. 单源步进（Step driver）

- **唯一驱动**：`Scene3D` 中的 `PhysicsLoop` 使用 `useFrame((_, delta) => executionEngineV2.physicsStep(delta))`。  
- **禁止**：在其它 `useFrame`、定时器或 `requestAnimationFrame` 中再调用 `physicsStep`（避免双源积分与双写 Store）。

## 2. 写回策略（Store 权威）

每帧 Cannon `world.step` 结束后，`PhysicsManager` 产出 `PhysicsStepResult`：

- `player`：玩家刚体位姿  
- `dynamicSprites`：非玩家且 `descriptor.type === 'dynamic'` 的刚体位姿（`objectKey` 与项目精灵 `id` 一致）

`ExecutionEngineV2.physicsStep` 内：

1. 与上一帧写入值比较 **平方距离**（`PHYS_TO_STORE_EPS_SQ`，默认 `1e-6`），仅当变化超过阈值才调用 `setPlayerPosition` / `updateProjectSpritesById`。  
2. 项目精灵多路变更 **合并为一次** `updateProjectSpritesById(batch)`。

静态体（`type: 'static'`）每帧在 step **前**从 `getPosition()`（读 Store）同步到刚体，不参与 `dynamicSprites` 写回。

## 3. 双向同步与优先级（脚本 vs 物理）

| 场景 | v1 行为 |
|------|---------|
| **玩家（dynamic）** | 积分结果写回 Store；脚本 `setObjectPosition` 先写 Store，下一帧 step 前 `syncPlayerBodyFromStore()` **teleport 刚体并清零速度**，避免与积分打架。 |
| **项目精灵 dynamic** | 积分结果批量写回 `project.sprites`；脚本 `setObjectPosition` 写 Store 后调用 `syncBodyFromStoreKey(id)` 覆盖刚体并清零速度。 |
| **后续扩展** | `rigidbody=true` 时脚本若改为「施力」而非 teleport，需在引擎层单独建模；当前 v1 **不**自动把位移积木转为力。 |

## 4. 碰撞事件（→ Bus → Hat）

- 所有带 `objectKey` 的刚体均注册 `collide` 监听；同一对 body 使用 `sort` 后的 pairKey **去重**（每 step 一次）。  
- 回调仍经 `ExecutionEngineV2.enablePhysics` → `emitRuntime(physics.collision)`，Read Model 与 Hat 见 `event-bus-v1.md`。

## 5. 停止与清理

- `stopExecution()`：`lastPhysicsWrittenPos.clear()`，`physics.enable(false)` 清空 world/bodies，事件与定时器由既有 `teardownEventRuntime` 处理。  
- 物理关闭后 `physicsStep` 立即返回：**无 step、无写回**。

## 6. 场景侧注册注意

- `ProjectSprites` 对项目精灵使用 `physicsBodyType: 'dynamic'`，且 `registerObject` 的 `useEffect` **仅依赖** `sprite.id` / `sprite.name`；`getPosition` 从 `useStore.getState()` 读取，避免每帧因 Store 更新而反复注销/重建刚体。

## 7. 相关源码

- `components/scene/PhysicsLoop.tsx`  
- `core/physics/physicsManager.ts`（`PhysicsStepResult`、`syncBodyFromStoreKey`、碰撞监听）  
- `core/runtime/executionEngineV2.ts`（`physicsStep`、`registerObject` 的 `physicsBodyType`）  
- `docs/state-binding-v1.md`  
