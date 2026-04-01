export interface ExampleProject {
  id: string;
  title: string;
  description: string;
  /** Blockly 工作区 XML（含根元素 `<xml>`） */
  xml: string;
  /** 关联的任务/关卡 id（可选） */
  taskId?: string;
}
