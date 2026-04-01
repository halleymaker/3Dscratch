## 里程碑1：`objectKey` 从 name → id 的迁移方案

目标：运行时“对象注册/空间侦测/点击事件”等逻辑以 **稳定的 `id`** 作为主键，避免重命名导致脚本引用失效；同时保留一段兼容期让旧项目/旧积木仍能按 name 工作。

### 背景问题
- 现在 `ExecutionEngineV2.objects: Map<string, ...>` 以 `name` 作为 key。
- UI 层允许重命名（例如 player.name / sprite.name），导致运行时的 objectKey 不稳定。
- Blockly dropdown 当前把 “显示文本”和“值”都用 name，重命名后脚本中保存的是旧 name。

### 迁移原则
- **主键稳定**：项目精灵使用 `Sprite.id` 作为 objectKey。
- **兼容期**：引擎维护 alias 映射（`alias -> objectKey`），支持用 name 查到 id。
- **最终态**：Codegen/脚本内部存储的 target 值为 id；UI 仅展示 name。

### 阶段拆分
#### Phase A（兼容层落地，零破坏）
- 引擎新增 alias 表：`objectAliases: Map<string, string>`
- `registerObject(objectKey, ..., { aliases })` 同时登记 aliases
- `resolveObjectKey(input)`：
  - 若 `objects.has(input)` → 直接使用
  - else 若 `aliases.has(input)` → 映射到 objectKey
  - else → 失败（返回 null / fallback）

#### Phase B（项目精灵切到 id）
- `ProjectSprites.tsx` 注册对象时：
  - key 用 `sprite.id`
  - aliases 包含 `sprite.name`
- 点击事件 `spriteClicked(...)` 改为发 id（或仍发 name，但引擎 resolve）

#### Phase C（Blockly dropdown 值切到 id）
- dropdown options：
  - label = `sprite.name`
  - value = `sprite.id`
  - player/stage 仍用固定 key（例如 `player`、`stage`）
- 生成代码保持：`__engine__.distanceTo(<dropdownValue>)` 等，值已是 id

#### Phase D（清理兼容）
- 统计/日志：发现再没有 name 访问时，逐步移除 alias 依赖
- 删除旧的 name-only options 与 fallback 分支

### 回滚策略
- 若出现线上项目无法运行：保留 `resolveObjectKey` 的 name fallback，不改脚本存储格式即可回滚到 name-based 行为。

### 需要改动的关键文件（当前仓库）
- `src/core/runtime/executionEngineV2.ts`：对象注册表、resolve、空间侦测、点击事件
- `src/components/scene/ProjectSprites.tsx`：注册 key 改成 `sprite.id`
- `src/components/blocks/blockDefinitions.ts`：dropdown options value 改为 id
- 相关测试：`src/core/runtime/sensingMorePhase3.test.ts`、`executionEngineV2.test.ts`

