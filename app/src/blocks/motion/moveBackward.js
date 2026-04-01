export const moveBackwardBlock = {
  type: "motion_move_backward",
  message0: "后退 %1 步",
  args0: [{ type: "input_value", name: "STEPS", check: "Number" }],
  previousStatement: null,
  nextStatement: null,
  colour: 230,
  tooltip: "让角色向后移动指定步数",
};

export function registerMoveBackward(/* Blockly */) {
  return moveBackwardBlock;
}

