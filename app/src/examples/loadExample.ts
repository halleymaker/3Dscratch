import * as Blockly from "blockly";
import { getExampleById } from "./exampleProjects";

/**
 * 将指定示例加载到 Blockly 工作区（会清空当前内容）。
 */
export function loadExampleIntoWorkspace(
  workspace: Blockly.WorkspaceSvg,
  exampleId: string,
): boolean {
  const ex = getExampleById(exampleId);
  if (!ex) return false;

  const parser = new DOMParser();
  const doc = parser.parseFromString(ex.xml, "text/xml");
  if (doc.getElementsByTagName("parsererror").length > 0) {
    return false;
  }

  try {
    Blockly.Xml.clearWorkspaceAndLoadFromXml(doc.documentElement, workspace);
    return true;
  } catch {
    return false;
  }
}
