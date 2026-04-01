## 依赖规则（团队硬约束）

数据流与 Store/物理/渲染的权威划分见 **`docs/state-binding-v1.md`**（State & Binding v1）。

积木生成代码 ABI、stop/yield 见 **`docs/codegen-contract-v1.md`**。

### 允许依赖方向（单向）
UI/Scene → Engine Facade → Subsystems → (纯 TS)

### 禁止项
- Codegen（`src/components/blocks/blockDefinitions.ts`）禁止直接读写 zustand store / DOM / Three objects
- UI/Scene 禁止直接 import/实例化 physics/video/audio/variables 子系统
- 子系统禁止 import React、禁止 import zustand store（通过引擎注入 getter/setter）

### 例外（允许但要标注原因）
- 工具箱下拉 options 需要读 store（如 `getSpriteNameOptions()`）允许存在，但应只用于 UI 展示，不参与脚本运行逻辑。

