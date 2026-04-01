import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WorkspaceSvg } from "blockly";
import * as Blockly from "blockly";
import { loadExampleIntoWorkspace } from "./loadExample";

vi.mock("blockly", async (importOriginal) => {
  const mod = await importOriginal<typeof import("blockly")>();
  return {
    ...mod,
    Xml: {
      ...mod.Xml,
      clearWorkspaceAndLoadFromXml: vi.fn(),
    },
  };
});

describe("loadExampleIntoWorkspace", () => {
  const fakeWs = {} as WorkspaceSvg;

  beforeEach(() => {
    vi.mocked(Blockly.Xml.clearWorkspaceAndLoadFromXml).mockReset();
    vi.mocked(Blockly.Xml.clearWorkspaceAndLoadFromXml).mockImplementation(() => {
      /* no-op */
    });
  });

  it("未知示例 id 返回 false", () => {
    expect(loadExampleIntoWorkspace(fakeWs, "not-an-example")).toBe(false);
    expect(Blockly.Xml.clearWorkspaceAndLoadFromXml).not.toHaveBeenCalled();
  });

  it("成功加载内置示例并调用 Blockly 加载 XML", () => {
    expect(loadExampleIntoWorkspace(fakeWs, "squareWalk")).toBe(true);
    expect(Blockly.Xml.clearWorkspaceAndLoadFromXml).toHaveBeenCalledTimes(1);
  });

  it("Blockly 加载抛错时返回 false", () => {
    vi.mocked(Blockly.Xml.clearWorkspaceAndLoadFromXml).mockImplementation(() => {
      throw new Error("load failed");
    });
    expect(loadExampleIntoWorkspace(fakeWs, "squareWalk")).toBe(false);
  });
});
