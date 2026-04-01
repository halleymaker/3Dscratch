# 代码生成与运行时注入（`__engine__` / `__player__`）

完整 ABI、stop 语义、必须 await 的清单见 **`docs/codegen-contract-v1.md`**（Codegen Contract v1）。

## 1. 注入机制（单一来源）

执行路径在 `ExecutionEngineV2` 中通过 `new Function` 注入两个形参：

| 形参名 | 运行时值 | 含义 |
|--------|-----------|------|
| `__player` | `legacyPlayerController` | 旧版角色控制器（移动/说/造型等） |
| `__engine__` | `ExecutionEngineV2` 实例 | 中心化门面：侦测、变量、物理、音视频等 |

- `executeFromWorkspace` / `runScriptCode`：均传入 `(this.legacyPlayerController, this)`。
- `executeCode`（直接跑字符串）：在 `ensureLegacyPlayerController()` 之后同样注入，与帽子脚本一致。

生成代码**禁止**依赖全局 `window.__engine__`；只依赖上述形参。

## 2. 统一模板（`src/core/codegen/blockCodegen.ts`）

| 辅助函数 | 生成形态 | 用途 |
|----------|-----------|------|
| `withTrace(block, code)` | `await __engine__.beforeBlock(...)` + 语句体 | 所有「积木语句」 |
| `playerAwait(name, args)` | `await __player.name(args)` | 异步角色 API |
| `playerSync(name, args)` | `__player.name(args)` | 同步角色 API |
| `playerExpr(name, args?)` | `__player.name(...)` | Reporter |
| `engineSync / engineAwait` | `__engine__.method(...)` | 引擎语句 |
| `engineExpr` | `__engine__.method(...)` | 引擎表达式 |
| `loudnessExpr` | `(__engine__.getLoudness?.() ?? 0)` | 可选 API |
| `safePlayerAwait` / `safeEngineSync` | try/catch 包装 | 可选，实验性积木 |
| `engineYield` | `await __engine__.yield()` | 循环内协作式让出（与 `control_*` 生成器配合） |

## 3. 安全调用

默认路径：**不**在每条语句外包 try/catch（避免吞错）。需要降级时使用 `safePlayerAwait` / `safeEngineSync`。

## 4. 与 Blockly 注册

`initCodeGenerators()` 在 `blockDefinitions.ts` 末尾注册所有 `javascriptGenerator.forBlock[...]`；修改生成逻辑时只改该文件 + `blockCodegen.ts`。

## 5. 分析脚本

- `npm run analyze:cross-module` — 跨模块依赖
- `npm run analyze:block-codegen` — 本文件中的生成器模式统计
