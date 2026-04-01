# 当前架构问题报告（与自动扫描对照）

本文档总结**中心化执行引擎 + R3F + Blockly** 下的主要耦合点；定量数据请运行：

```bash
npm run analyze:cross-module
```

生成物：

- `docs/generated/cross-module-report.md` — 可读报告
- `docs/generated/cross-module-data.json` — 机器可读数据

## 1. 已识别的穿透依赖（摘要）

| 类型 | 现状 | 风险 | 建议 |
|------|------|------|------|
| **blocks → store** | `blockDefinitions` / `BlocklyWorkspace` 为下拉读取 `useStore` | 与「codegen 只调 `__engine__`」理想边界不一致 | 标为 **UI-only**；或改为加载项目时注入 options |
| **scene → engine** | `Player` / `ProjectSprites` / `CameraController` 等直接 `executionEngineV2.*` | 协议分散，测试难 mock | 保留最小 API（register / click / physicsStep）；长期收敛为 `registerSceneBridge(api)` |
| **scene → store** | 组件订阅 zustand 渲染 | 符合数据流 | 保持；物理回写应经里程碑 1 的批量 actions |
| **runtime → store** | `ExecutionEngineV2` 写 player/project/execution | 设计内 | 保持单一写入口 |
| **ui → engine** | Header / ControlPanel 调执行 | 设计内 | 保持 |

## 2. 架构缺口（待协议层补齐）

1. **统一事件总线**：原始输入（键/点击/舞台）与领域事件（碰撞/广播）尚未全部经同一 envelope。
2. **物理 ↔ Store 写回**：需稳定批量更新与 epsilon，避免每帧 set 导致 React 抖动。
3. **Codegen 与 Store**：下拉数据源的「例外」需在文档中显式列出，避免新同事误在 codegen 里写业务 store。

## 3. Runtime Facade 分层入口

| 入口 | 说明 |
|------|------|
| `src/core/runtime/runtimeFacade.ts` | TypeScript **接口** `RuntimeFacade`（契约） |
| `src/core/runtime/executionEngineV2.ts` | **实现** `ExecutionEngineV2`，单例 `executionEngineV2` |
| `src/core/RuntimeFacade.ts` | **7 模块聚合**（execution / events / objects / sensing / variables / physics / media） |
| `src/core/RuntimeFacade.js` | 与上者等价 re-export（`.js` 路径需求） |

脚本与报告随代码迭代会变化；发版前可对比 `cross-module-data.json` 中 `penetrations` 是否减少。
