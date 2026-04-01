# 跨模块依赖分析报告（自动生成）

> 生成时间：2026-03-31T22:41:36.414Z
> 命令：`node scripts/analyze-cross-module.mjs`

## 1. 统计概览

| 指标 | 值 |
|------|-----|
| 扫描源文件数（不含 *.test/*.spec） | 107 |
| 引用 `executionEngineV2` 的文件数 | 10 |
| 引用 `useStore` / `@/store` 的文件数 | 16 |

## 2. 穿透依赖（启发式规则）

说明：**info** 多为设计内行为；**warn** 建议后续收敛到 Facade/注册钩子。

| 严重度 | 类型 | 文件 | 说明 |
|--------|------|------|------|
| warn | blocks→store | `components/blocks/blockDefinitions.ts` | Codegen 层读 store（多为下拉选项）；理想应经 facade 或注入 options |
| warn | blocks→store | `components/blocks/BlocklyWorkspace.tsx` | Codegen 层读 store（多为下拉选项）；理想应经 facade 或注入 options |
| warn | scene→engine | `components/scene/CameraController.tsx` | Scene 直接调引擎：适合 register/事件上报；长期可收敛为 registerSceneHooks(facade) |
| warn | scene→engine | `components/scene/GridFloor.tsx` | Scene 直接调引擎：适合 register/事件上报；长期可收敛为 registerSceneHooks(facade) |
| info | scene→store | `components/scene/ParticlesLayer.tsx` | 渲染层订阅 store 属正常数据流 |
| warn | scene→engine | `components/scene/PhysicsLoop.tsx` | Scene 直接调引擎：适合 register/事件上报；长期可收敛为 registerSceneHooks(facade) |
| info | scene→store | `components/scene/Player.tsx` | 渲染层订阅 store 属正常数据流 |
| warn | scene→engine | `components/scene/Player.tsx` | Scene 直接调引擎：适合 register/事件上报；长期可收敛为 registerSceneHooks(facade) |
| warn | scene→engine | `components/scene/ProjectSprites.tsx` | Scene 直接调引擎：适合 register/事件上报；长期可收敛为 registerSceneHooks(facade) |
| info | scene→store | `components/scene/ProjectSprites.tsx` | 渲染层订阅 store 属正常数据流 |
| warn | scene→engine | `components/scene/TargetCube.tsx` | Scene 直接调引擎：适合 register/事件上报；长期可收敛为 registerSceneHooks(facade) |
| info | ui→engine | `components/ui/ControlPanel.tsx` | 控制面板调引擎属正常 |
| info | ui→engine | `components/ui/Header.tsx` | 控制面板调引擎属正常 |
| info | runtime→store | `core/runtime/executionEngine.ts` | 引擎写 store 为设计内行为 |
| info | runtime→store | `core/runtime/executionEngineV2.ts` | 引擎写 store 为设计内行为 |

## 3. 直接依赖 `executionEngineV2` 的文件

- `src/components/scene/CameraController.tsx`
- `src/components/scene/GridFloor.tsx`
- `src/components/scene/PhysicsLoop.tsx`
- `src/components/scene/Player.tsx`
- `src/components/scene/ProjectSprites.tsx`
- `src/components/scene/TargetCube.tsx`
- `src/components/ui/ControlPanel.tsx`
- `src/components/ui/Header.tsx`
- `src/core/RuntimeFacade.ts`
- `src/core/runtime/executionEngine.ts`

## 4. 直接依赖 Store 的文件

- `src/App.tsx`
- `src/components/ai/AIChatPanel.tsx`
- `src/components/ai/CodeGenerator.tsx`
- `src/components/ai/ErrorDiagnosisPanel.tsx`
- `src/components/ai/LearningDashboard.tsx`
- `src/components/blocks/BlocklyWorkspace.tsx`
- `src/components/blocks/blockDefinitions.ts`
- `src/components/scene/ParticlesLayer.tsx`
- `src/components/scene/Player.tsx`
- `src/components/scene/ProjectSprites.tsx`
- `src/components/ui/ControlPanel.tsx`
- `src/components/ui/Header.tsx`
- `src/components/ui/SpritePanel.tsx`
- `src/components/ui/StatusBar.tsx`
- `src/core/runtime/executionEngine.ts`
- `src/core/runtime/executionEngineV2.ts`

## 5. 高频 import 前缀（Top 40）

| 前缀 | 次数 |
|------|------|
| `@` | 158 |
| `react` | 63 |
| `@radix-ui` | 34 |
| `lucide-react` | 28 |
| `.` | 25 |
| `blockly` | 13 |
| `class-variance-authority` | 12 |
| `framer-motion` | 9 |
| `@react-three` | 7 |
| `zustand` | 7 |
| `three` | 3 |
| `recharts` | 2 |
| `react-day-picker` | 1 |
| `embla-carousel-react` | 1 |
| `cmdk` | 1 |
| `vaul` | 1 |
| `react-hook-form` | 1 |
| `input-otp` | 1 |
| `react-resizable-panels` | 1 |
| `next-themes` | 1 |
| `sonner` | 1 |
| `cannon-es` | 1 |
| `clsx` | 1 |
| `tailwind-merge` | 1 |
| `react-dom` | 1 |

## 6. 架构问题摘要（基于当前扫描）

1. **Scene ↔ Engine**：多个 scene 组件直接 `import executionEngineV2` 做注册/点击上报——功能正确，但协议分散；建议统一 `registerObject` / `spriteClicked` 仅经 Facade 文档化。
2. **Blocks ↔ Store**：`blockDefinitions` 等为下拉读取 store——与「codegen 只调 __engine__」存在张力；可接受为 **UI-only**，或改为构建时快照。
3. **Engine ↔ Store**：`ExecutionEngineV2` 持有 store 为**单一写入口**，符合中心化设计。
4. **后续**：引入统一 Event Bus 后，Scene 只 `emitRawEvent`，由 Engine 写入 read-model。

完整 JSON：`docs/generated/cross-module-data.json`
