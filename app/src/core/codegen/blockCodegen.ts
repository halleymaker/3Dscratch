/**
 * 统一 Blockly → JavaScript 代码生成契约
 *
 * - 注入名必须与 ExecutionEngineV2 中 `new Function('__player', '__engine__', code)` 一致
 * - 生成代码只允许引用 __player / __engine__（及纯运算积木的 Math/String）
 * @see docs/codegen-injection.md
 */
import type * as Blockly from "blockly";

/** 与运行时 Function 形参一致：引擎实例 */
export const CG_ENGINE = "__engine__" as const;
/** 与运行时 Function 形参一致：legacy Player 控制器 */
export const CG_PLAYER = "__player" as const;

export const CG = {
  engine: CG_ENGINE,
  player: CG_PLAYER,
} as const;

/**
 * 语句块：每个积木前注入 beforeBlock（调试用高亮/断点/暂停）
 */
export function withTrace(block: Blockly.Block, code: string): string {
  const id = block.id;
  const type = block.type;
  return `await ${CG_ENGINE}.beforeBlock({ blockId: '${id}', blockType: '${type}' });
${code}`;
}

/** await __player.method(args) */
export function playerAwait(method: string, args: string): string {
  return `await ${CG_PLAYER}.${method}(${args})`;
}

/** __player.method(args); （无 await） */
export function playerSync(method: string, args: string): string {
  return args === "" ? `${CG_PLAYER}.${method}()` : `${CG_PLAYER}.${method}(${args})`;
}

/** 表达式：__player.method(args) */
export function playerExpr(method: string, args = ""): string {
  return args ? `${CG_PLAYER}.${method}(${args})` : `${CG_PLAYER}.${method}()`;
}

/** __engine__.method(args); （同步语句，无 await） */
export function engineSync(method: string, args: string): string {
  return `${CG_ENGINE}.${method}(${args});\n`;
}

/** await __engine__.method(args);\n */
export function engineAwait(method: string, args: string): string {
  return `await ${CG_ENGINE}.${method}(${args});\n`;
}

/** 长循环内协作式让出（Codegen Contract v1）：`await __engine__.yield()` */
export function engineYield(): string {
  return `await ${CG_ENGINE}.yield();\n`;
}

/** 表达式：__engine__.method(args) */
export function engineExpr(method: string, args = ""): string {
  return args ? `${CG_ENGINE}.${method}(${args})` : `${CG_ENGINE}.${method}()`;
}

/** 响度（可选链 + 默认 0） */
export function loudnessExpr(): string {
  return `(${CG_ENGINE}.getLoudness?.() ?? 0)`;
}

/**
 * 安全调用：Player 方法不存在或抛错时不中断整条脚本（可选用于实验性积木）
 */
export function safePlayerAwait(method: string, args: string): string {
  return `await (async () => { try { return await ${CG_PLAYER}.${method}(${args}); } catch (_e) { return undefined; } })()`;
}

/**
 * 安全调用：Engine 方法（同步路径）
 */
export function safeEngineSync(method: string, args: string): string {
  return `try { ${CG_ENGINE}.${method}(${args}); } catch (_e) {}\n`;
}
