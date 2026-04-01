export const moveForwardBlock = {
  type: "motion_move_forward",
  message0: "前进 %1 步",
  args0: [{ type: "input_value", name: "STEPS", check: "Number" }],
  previousStatement: null,
  nextStatement: null,
  colour: 230,
  tooltip: "让角色向前移动指定步数",
};

/**
 * 说明：当前项目实际的积木注册/代码生成在 `src/components/blocks/blockDefinitions.ts`。
 * 这里提供需求文档要求的交付文件路径与积木元信息（门面层）。
 */
export function registerMoveForward(/* Blockly */) {
  return moveForwardBlock;
}

