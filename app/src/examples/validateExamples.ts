/**
 * 校验示例 Blockly XML 是否可被解析且包含至少一个积木。
 * 不依赖 Blockly 运行时，便于单元测试。
 */

export interface ValidateExampleXmlResult {
  ok: boolean;
  errors: string[];
  blockTypes: string[];
}

function collectBlockTypes(root: Element): string[] {
  const types: string[] = [];
  const blocks = root.getElementsByTagName("block");
  for (let i = 0; i < blocks.length; i++) {
    const t = blocks[i].getAttribute("type");
    if (t) types.push(t);
  }
  return types;
}

export function validateExampleXml(xmlText: string): ValidateExampleXmlResult {
  const errors: string[] = [];
  if (!xmlText || !xmlText.trim()) {
    return { ok: false, errors: ["XML 为空"], blockTypes: [] };
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "text/xml");
  const parseErr = doc.getElementsByTagName("parsererror");
  if (parseErr.length > 0) {
    const msg = parseErr[0].textContent?.trim() || "解析错误";
    return { ok: false, errors: [msg], blockTypes: [] };
  }

  const root = doc.documentElement;
  if (!root) {
    return { ok: false, errors: ["无根元素"], blockTypes: [] };
  }

  if (root.tagName.toLowerCase() === "parsererror") {
    return { ok: false, errors: ["XML 解析失败"], blockTypes: [] };
  }

  if (root.tagName.toLowerCase() !== "xml") {
    errors.push(`根元素应为 xml，当前为 ${root.tagName}`);
  }

  const blockTypes = collectBlockTypes(root);
  if (blockTypes.length === 0) {
    errors.push("未找到任何 block 元素或缺少 type 属性");
  }

  return {
    ok: errors.length === 0,
    errors,
    blockTypes,
  };
}

export function validateAllExampleXml(
  entries: ReadonlyArray<{ id: string; xml: string }>,
): { ok: boolean; failures: Array<{ id: string; errors: string[] }> } {
  const failures: Array<{ id: string; errors: string[] }> = [];
  for (const e of entries) {
    const r = validateExampleXml(e.xml);
    if (!r.ok) {
      failures.push({ id: e.id, errors: r.errors });
    }
  }
  return { ok: failures.length === 0, failures };
}
