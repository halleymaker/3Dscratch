/**
 * Cross-module dependency scanner for app/src.
 * Run: node scripts/analyze-cross-module.mjs
 * Writes: docs/generated/cross-module-report.md + cross-module-data.json
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src");
const OUT_DIR = path.join(ROOT, "docs", "generated");
const OUT_MD = path.join(OUT_DIR, "cross-module-report.md");
const OUT_JSON = path.join(OUT_DIR, "cross-module-data.json");

const EXT = new Set([".ts", ".tsx"]);
const SKIP = new Set(["node_modules"]);

/** @param {string} dir */
function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const name of fs.readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, files);
    else if (EXT.has(path.extname(p)) && !/\.(test|spec)\.(ts|tsx)$/.test(p)) files.push(p);
  }
  return files;
}

/** @param {string} filePath */
function layerOf(filePath) {
  const rel = path.relative(SRC, filePath).replace(/\\/g, "/");
  if (rel.startsWith("components/scene/")) return "scene";
  if (rel.startsWith("components/blocks/")) return "blocks";
  if (rel.startsWith("components/ui/")) return "ui";
  if (rel.startsWith("components/ai/")) return "ai";
  if (rel.startsWith("store/")) return "store";
  if (rel.startsWith("core/runtime/")) return "runtime";
  if (rel.startsWith("core/")) return "core";
  if (rel.startsWith("services/")) return "services";
  if (rel.startsWith("components/")) return "components";
  return "other";
}

const IMPORT_RE =
  /(?:import\s+(?:[\w*{}\s,]*?from\s+)?|import\s*\(\s*)['"]([^'"]+)['"]/g;

/** @param {string} content */
function extractImports(content) {
  const out = [];
  let m;
  IMPORT_RE.lastIndex = 0;
  while ((m = IMPORT_RE.exec(content)) !== null) {
    out.push(m[1]);
  }
  return out;
}

/** Classify penetration (heuristic) */
function classifyPenetration(fromLayer, importPath) {
  const p = importPath;
  if (p.startsWith("@/store") || p.includes("/store/useStore")) {
    if (fromLayer === "blocks") return { kind: "blocks→store", severity: "warn", note: "Codegen 层读 store（多为下拉选项）；理想应经 facade 或注入 options" };
    if (fromLayer === "scene") return { kind: "scene→store", severity: "info", note: "渲染层订阅 store 属正常数据流" };
    if (fromLayer === "runtime") return { kind: "runtime→store", severity: "info", note: "引擎写 store 为设计内行为" };
  }
  if (p.includes("executionEngineV2") || p.endsWith("executionEngineV2")) {
    if (fromLayer === "scene") return { kind: "scene→engine", severity: "warn", note: "Scene 直接调引擎：适合 register/事件上报；长期可收敛为 registerSceneHooks(facade)" };
    if (fromLayer === "ui") return { kind: "ui→engine", severity: "info", note: "控制面板调引擎属正常" };
  }
  if (p.includes("@react-three") || p.includes("three")) {
    if (fromLayer === "runtime" || fromLayer === "core") return { kind: "core→three", severity: "warn", note: "核心层若 import Three 可能破坏分层；需核对" };
  }
  return null;
}

function main() {
  const files = walk(SRC);
  /** @type {Array<{from:string, to:string, layer:string, imports:string[], penetrations:any[]}>} */
  const edges = [];
  const importCounts = new Map();
  const engineUsers = [];
  const storeUsers = [];

  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    const imports = extractImports(content);
    const layer = layerOf(file);
    const rel = path.relative(SRC, file).replace(/\\/g, "/");
    const pens = [];

    for (const imp of imports) {
      const key = imp.split("/")[0] || imp;
      importCounts.set(key, (importCounts.get(key) || 0) + 1);
      const pen = classifyPenetration(layer, imp);
      if (pen) pens.push({ import: imp, ...pen });
    }

    if (imports.some((i) => i.includes("executionEngineV2"))) engineUsers.push(rel);
    if (imports.some((i) => i.includes("useStore") || i.includes("@/store"))) storeUsers.push(rel);

    edges.push({ from: rel, layer, imports, penetrations: pens });
  }

  const allPenetrations = edges.flatMap((e) =>
    e.penetrations.map((p) => ({ file: e.from, layer: e.layer, ...p }))
  );

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const json = {
    generatedAt: new Date().toISOString(),
    fileCount: files.length,
    engineImportFiles: engineUsers.sort(),
    storeImportFiles: storeUsers.sort(),
    penetrations: allPenetrations,
    topImportPrefixes: [...importCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 40),
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(json, null, 2), "utf8");

  const md = `# 跨模块依赖分析报告（自动生成）

> 生成时间：${json.generatedAt}
> 命令：\`node scripts/analyze-cross-module.mjs\`

## 1. 统计概览

| 指标 | 值 |
|------|-----|
| 扫描源文件数（不含 *.test/*.spec） | ${json.fileCount} |
| 引用 \`executionEngineV2\` 的文件数 | ${engineUsers.length} |
| 引用 \`useStore\` / \`@/store\` 的文件数 | ${storeUsers.length} |

## 2. 穿透依赖（启发式规则）

说明：**info** 多为设计内行为；**warn** 建议后续收敛到 Facade/注册钩子。

| 严重度 | 类型 | 文件 | 说明 |
|--------|------|------|------|
${allPenetrations
  .map(
    (p) =>
      `| ${p.severity} | ${p.kind} | \`${p.file}\` | ${p.note ?? ""} |`
  )
  .join("\n") || "| — | — | — | 无命中 |"}

## 3. 直接依赖 \`executionEngineV2\` 的文件

${engineUsers.map((f) => `- \`src/${f}\``).join("\n")}

## 4. 直接依赖 Store 的文件

${storeUsers.map((f) => `- \`src/${f}\``).join("\n")}

## 5. 高频 import 前缀（Top 40）

| 前缀 | 次数 |
|------|------|
${json.topImportPrefixes.map(([k, v]) => `| \`${k}\` | ${v} |`).join("\n")}

## 6. 架构问题摘要（基于当前扫描）

1. **Scene ↔ Engine**：多个 scene 组件直接 \`import executionEngineV2\` 做注册/点击上报——功能正确，但协议分散；建议统一 \`registerObject\` / \`spriteClicked\` 仅经 Facade 文档化。
2. **Blocks ↔ Store**：\`blockDefinitions\` 等为下拉读取 store——与「codegen 只调 __engine__」存在张力；可接受为 **UI-only**，或改为构建时快照。
3. **Engine ↔ Store**：\`ExecutionEngineV2\` 持有 store 为**单一写入口**，符合中心化设计。
4. **后续**：引入统一 Event Bus 后，Scene 只 \`emitRawEvent\`，由 Engine 写入 read-model。

完整 JSON：\`docs/generated/cross-module-data.json\`
`;

  fs.writeFileSync(OUT_MD, md, "utf8");
  console.log("Wrote:", OUT_MD);
  console.log("Wrote:", OUT_JSON);
}

main();
