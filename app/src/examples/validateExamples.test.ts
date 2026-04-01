import { describe, expect, it } from "vitest";
import {
  EXAMPLE_PROJECTS,
  getExampleById,
} from "./exampleProjects";
import {
  validateAllExampleXml,
  validateExampleXml,
} from "./validateExamples";

const validMinimalXml =
  '<xml xmlns="https://developers.google.com/blockly/xml"><block type="x"></block></xml>';

describe("validateExampleXml", () => {
  it("拒绝空字符串", () => {
    const r = validateExampleXml("");
    expect(r.ok).toBe(false);
    expect(r.errors.length).toBeGreaterThan(0);
  });

  it("接受合法 Blockly 片段", () => {
    const r = validateExampleXml(
      '<xml xmlns="https://developers.google.com/blockly/xml"><block type="math_number" x="0" y="0"><field name="NUM">1</field></block></xml>',
    );
    expect(r.ok).toBe(true);
    expect(r.blockTypes).toContain("math_number");
  });

  it("拒绝非 xml 根元素", () => {
    const r = validateExampleXml("<foo><block type=\"a\"></block></foo>");
    expect(r.ok).toBe(false);
    expect(r.errors.some((e) => e.includes("根元素"))).toBe(true);
  });

  it("拒绝无 block 的文档", () => {
    const r = validateExampleXml(
      '<xml xmlns="https://developers.google.com/blockly/xml"></xml>',
    );
    expect(r.ok).toBe(false);
    expect(r.errors.some((e) => e.includes("未找到"))).toBe(true);
  });

  it("非法 XML 触发解析错误分支", () => {
    const r = validateExampleXml("<<<");
    expect(r.ok).toBe(false);
    expect(r.errors.length).toBeGreaterThan(0);
  });
});

describe("validateAllExampleXml", () => {
  it("汇总多条中的失败项", () => {
    const r = validateAllExampleXml([
      { id: "ok", xml: validMinimalXml },
      { id: "bad", xml: "" },
    ]);
    expect(r.ok).toBe(false);
    expect(r.failures).toHaveLength(1);
    expect(r.failures[0]?.id).toBe("bad");
  });
});

describe("内置示例", () => {
  it("共 5 个且 id 唯一", () => {
    expect(EXAMPLE_PROJECTS.length).toBe(6);
    const ids = new Set(EXAMPLE_PROJECTS.map((p) => p.id));
    expect(ids.size).toBe(6);
  });

  it("每个示例 XML 校验通过", () => {
    const { failures } = validateAllExampleXml(EXAMPLE_PROJECTS);
    expect(failures).toEqual([]);
  });

  it("getExampleById 可检索", () => {
    expect(getExampleById("squareWalk")?.title).toBeDefined();
    expect(getExampleById("nonexistent")).toBeUndefined();
  });

  it("正方形示例包含运动与事件积木", () => {
    const xml = getExampleById("squareWalk")?.xml ?? "";
    const r = validateExampleXml(xml);
    expect(r.ok).toBe(true);
    expect(r.blockTypes).toContain("event_whenflagclicked");
    expect(r.blockTypes).toContain("motion_move_forward");
  });
});
