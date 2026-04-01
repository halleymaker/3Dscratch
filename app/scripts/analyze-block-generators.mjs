/**
 * 扫描 blockDefinitions.ts 中的 javascriptGenerator.forBlock，分类调用模式。
 * 输出：docs/generated/block-codegen-patterns.md
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src", "components", "blocks", "blockDefinitions.ts");
const OUT_DIR = path.join(ROOT, "docs", "generated");
const OUT = path.join(OUT_DIR, "block-codegen-patterns.md");

const text = fs.readFileSync(SRC, "utf8");

const blockRe = /javascriptGenerator\.forBlock\['([^']+)'\]\s*=/g;
const blocks = [];
let m;
while ((m = blockRe.exec(text)) !== null) {
  blocks.push(m[1]);
}

function count(pat) {
  const r = new RegExp(pat, "g");
  return (text.match(r) || []).length;
}

const patterns = [
  { name: "withTrace（语句块高亮）", re: "withTrace\\(" },
  { name: "playerAwait / playerSync / playerExpr", re: "player(Await|Sync|Expr)\\(" },
  { name: "engineSync / engineAwait / engineExpr / loudnessExpr", re: "(engineSync|engineAwait|engineExpr|loudnessExpr)\\(" },
  { name: "裸 __player.（未用 helper，应逐步清零）", re: "__player\\." },
  { name: "裸 __engine__.（未用 helper，应逐步清零）", re: "__engine__\\." },
];

fs.mkdirSync(OUT_DIR, { recursive: true });

const md = `# 积木代码生成器模式扫描（自动生成）

> 源文件：\`src/components/blocks/blockDefinitions.ts\`
> 已注册 \`forBlock\` 数量：**${blocks.length}**

## 1. 调用模式计数

| 模式 | 出现次数 |
|------|----------|
${patterns.map((p) => `| ${p.name} | ${count(p.re)} |`).join("\n")}

## 2. 分类约定（目标态）

| 类别 | 推荐 API | 说明 |
|------|-----------|------|
| 运动/外观 | \`playerAwait\` / \`playerSync\` / \`playerExpr\` | 对应 legacy \`__player\` |
| 侦测/变量/物理/3D | \`engineExpr\` / \`engineSync\` / \`engineAwait\` | 对应 \`__engine__\` |
| 语句块 | \`withTrace\` 包裹 | 注入 \`beforeBlock\` |

## 3. 积木类型列表（前 80 个）

${blocks
  .slice(0, 80)
  .map((t) => `- \`${t}\``)
  .join("\n")}
${blocks.length > 80 ? `\n… 共 ${blocks.length} 个，详见源文件。\n` : ""}

运行 \`npm run analyze:block-codegen\` 可刷新本报告。
`;

fs.writeFileSync(OUT, md, "utf8");
console.log("Wrote:", OUT);
