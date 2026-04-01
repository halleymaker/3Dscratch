/** Codegen Contract v1：`useStore` 仅用于工具箱下拉（getSpriteNameOptions），生成代码字符串必须只引用 __engine__/__player__。 */
import * as Blockly from 'blockly';
import { javascriptGenerator, Order } from 'blockly/javascript';
import { useStore } from '@/store/useStore';
import {
  withTrace,
  playerAwait,
  playerSync,
  playerExpr,
  engineSync,
  engineAwait,
  engineExpr,
  engineYield,
  loudnessExpr,
} from '@/core/codegen/blockCodegen';

// 积木颜色定义 - 使用Scratch标准颜色
const COLORS = {
  motion: 230,   // 运动 - 蓝色 (#4C97FF)
  looks: 260,    // 外观 - 紫色 (#CF63CF)
  control: 45,   // 控制 - 黄色 (#FFAB19)
  event: 20,     // 事件 - 棕色 (#CC5C22)
  sensing: 75,   // 侦测 - 浅蓝 (#5CB1D6)
  operators: 35, // 运算 - 绿色 (#59C059)
  variables: 55, // 变量 - 橙色 (#FF8C1A)
};

// objectKey 下拉：优先用稳定 id；兼容期保留 name 作为 value
const getSpriteNameOptions = (): [string, string][] => {
  try {
    const state = useStore.getState();
    const playerName = state.player?.name || '角色1';
    const projectSprites = state.project?.sprites || [];

    const out: [string, string][] = [];

    // 玩家：统一 key 用 player，但兼容旧值
    out.push([playerName, 'player']);
    out.push(['角色1', '角色1']);
    out.push(['player', 'player']);

    // 项目精灵：主 value 用 id；兼容期同时提供 name value
    projectSprites.forEach((s) => {
      if (!s?.id || !s?.name) return;
      out.push([s.name, s.id]);
      out.push([`${s.name}（兼容）`, s.name]);
    });

    // 去重（按 value）
    const seen = new Set<string>();
    return out.filter(([_, v]) => {
      if (!v) return false;
      if (seen.has(v)) return false;
      seen.add(v);
      return true;
    });
  } catch {
    return [['角色1', '角色1'], ['目标1', '目标1']];
  }
};

// ============================================
// 运动类积木 (15个) - 蓝色
// ============================================
export const motionBlocks = [
  // 1. 前进X步
  {
    type: 'motion_move_forward',
    message0: '前进 %1 步',
    args0: [
      {
        type: 'input_value',
        name: 'STEPS',
        check: 'Number',
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '让角色向前移动指定步数',
  },
  // 2. 后退X步
  {
    type: 'motion_move_backward',
    message0: '后退 %1 步',
    args0: [
      {
        type: 'input_value',
        name: 'STEPS',
        check: 'Number',
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '让角色向后移动指定步数',
  },
  // 3. 左转X度
  {
    type: 'motion_turn_left',
    message0: '左转 %1 度',
    args0: [
      {
        type: 'input_value',
        name: 'DEGREES',
        check: 'Number',
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '让角色向左旋转指定角度',
  },
  // 4. 右转X度
  {
    type: 'motion_turn_right',
    message0: '右转 %1 度',
    args0: [
      {
        type: 'input_value',
        name: 'DEGREES',
        check: 'Number',
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '让角色向右旋转指定角度',
  },
  // 5. 在3D空间移动
  {
    type: 'motion_move_in_3d',
    message0: '在3D空间移动 x:%1 y:%2 z:%3',
    args0: [
      { type: 'input_value', name: 'X', check: 'Number' },
      { type: 'input_value', name: 'Y', check: 'Number' },
      { type: 'input_value', name: 'Z', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '移动到指定的3D坐标位置',
  },
  // 6. 跳跃
  {
    type: 'motion_jump',
    message0: '跳跃 %1',
    args0: [
      {
        type: 'input_value',
        name: 'HEIGHT',
        check: 'Number',
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '让角色跳跃指定高度',
  },
  // 7. 移到随机位置
  {
    type: 'motion_go_to_random',
    message0: '移到随机位置',
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '移动到场景中的随机位置',
  },
  // 8. 移到X:Y位置
  {
    type: 'motion_go_to_x_y',
    message0: '移到 x:%1 y:%2',
    args0: [
      { type: 'input_value', name: 'X', check: 'Number' },
      { type: 'input_value', name: 'Y', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '移动到指定的X,Y坐标位置',
  },
  // 9. 滑行到
  {
    type: 'motion_glide_to',
    message0: '在 %1 秒内滑行到 x:%2 y:%3',
    args0: [
      { type: 'input_value', name: 'SECONDS', check: 'Number' },
      { type: 'input_value', name: 'X', check: 'Number' },
      { type: 'input_value', name: 'Y', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '平滑移动到指定位置',
  },
  // 10. 面向X方向
  {
    type: 'motion_point_in_direction',
    message0: '面向 %1 方向',
    args0: [
      {
        type: 'input_value',
        name: 'DIRECTION',
        check: 'Number',
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '设置角色的朝向角度',
  },
  // 11. 面向角色
  {
    type: 'motion_point_towards',
    message0: '面向 %1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'TARGET',
        options: [
          ['鼠标指针', '_mouse_'],
          ['随机位置', '_random_'],
        ],
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '面向指定的目标',
  },
  // 12. 将X坐标增加X
  {
    type: 'motion_change_x_by',
    message0: '将x坐标增加 %1',
    args0: [
      { type: 'input_value', name: 'DX', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '在x轴方向上移动指定距离',
  },
  // 13. 将Y坐标增加X
  {
    type: 'motion_change_y_by',
    message0: '将y坐标增加 %1',
    args0: [
      { type: 'input_value', name: 'DY', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '在y轴方向上移动指定距离',
  },
  // 14. 将X坐标设为X
  {
    type: 'motion_set_x_to',
    message0: '将x坐标设为 %1',
    args0: [
      { type: 'input_value', name: 'X', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '设置x轴坐标位置',
  },
  // 15. 将Y坐标设为Y
  {
    type: 'motion_set_y_to',
    message0: '将y坐标设为 %1',
    args0: [
      { type: 'input_value', name: 'Y', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.motion,
    tooltip: '设置y轴坐标位置',
  },
];

// ============================================
// 外观类积木 (16个) - 紫色
// ============================================
export const looksBlocks = [
  // 16. 说X秒
  {
    type: 'looks_say_for_seconds',
    message0: '说 %1 %2 秒',
    args0: [
      { type: 'input_value', name: 'TEXT', check: 'String' },
      { type: 'input_value', name: 'SECONDS', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '显示气泡对话框一段时间',
  },
  // 17. 说
  {
    type: 'looks_say',
    message0: '说 %1',
    args0: [
      { type: 'input_value', name: 'TEXT', check: 'String' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '显示气泡对话框',
  },
  // 18. 思考X秒
  {
    type: 'looks_think_for_seconds',
    message0: '思考 %1 %2 秒',
    args0: [
      { type: 'input_value', name: 'TEXT', check: 'String' },
      { type: 'input_value', name: 'SECONDS', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '显示思考气泡一段时间',
  },
  // 19. 思考
  {
    type: 'looks_think',
    message0: '思考 %1',
    args0: [
      { type: 'input_value', name: 'TEXT', check: 'String' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '显示思考气泡',
  },
  // 20. 显示
  {
    type: 'looks_show',
    message0: '显示',
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '显示角色',
  },
  // 21. 隐藏
  {
    type: 'looks_hide',
    message0: '隐藏',
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '隐藏角色',
  },
  // 22. 切换造型
  {
    type: 'looks_switch_costume',
    message0: '换成 %1 造型',
    args0: [
      {
        type: 'field_dropdown',
        name: 'COSTUME',
        options: [
          ['造型1', 'costume1'],
          ['造型2', 'costume2'],
          ['造型3', 'costume3'],
        ],
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '切换角色的3D模型',
  },
  // 23. 下一个造型
  {
    type: 'looks_next_costume',
    message0: '下一个造型',
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '切换到下一个造型',
  },
  // 24. 将大小增加X
  {
    type: 'looks_change_size_by',
    message0: '将大小增加 %1',
    args0: [
      { type: 'input_value', name: 'CHANGE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '按比例改变角色大小',
  },
  // 25. 将大小设为X%
  {
    type: 'looks_set_size_to',
    message0: '将大小设为 %1 %',
    args0: [
      { type: 'input_value', name: 'SIZE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '设置角色大小百分比',
  },
  // 26. 将颜色特效增加X
  {
    type: 'looks_change_color_effect',
    message0: '将 %1 特效增加 %2',
    args0: [
      {
        type: 'field_dropdown',
        name: 'EFFECT',
        options: [
          ['颜色', 'color'],
          ['亮度', 'brightness'],
          ['透明度', 'ghost'],
        ],
      },
      { type: 'input_value', name: 'CHANGE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '增加视觉效果',
  },
  // 27. 将颜色特效设为X
  {
    type: 'looks_set_color_effect',
    message0: '将 %1 特效设为 %2',
    args0: [
      {
        type: 'field_dropdown',
        name: 'EFFECT',
        options: [
          ['颜色', 'color'],
          ['亮度', 'brightness'],
          ['透明度', 'ghost'],
        ],
      },
      { type: 'input_value', name: 'VALUE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '设置视觉效果',
  },
  // 28. 清除图形特效
  {
    type: 'looks_clear_graphic_effects',
    message0: '清除图形特效',
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '清除所有视觉效果',
  },
  // 29. 移到最上层
  {
    type: 'looks_go_to_front',
    message0: '移到最上层',
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '将角色移到渲染最上层',
  },
  // 30. 下移X层
  {
    type: 'looks_go_back_layers',
    message0: '下移 %1 层',
    args0: [
      { type: 'input_value', name: 'LAYERS', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '将角色在渲染顺序中下移',
  },
  // 31. 换成颜色
  {
    type: 'looks_set_color',
    message0: '换成 %1 颜色',
    args0: [
      {
        type: 'field_colour',
        name: 'COLOR',
        colour: '#ff6600',
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.looks,
    tooltip: '改变角色颜色',
  },
  // 31+. 造型编号（对齐里程碑2清单：costume_number）
  {
    type: 'looks_costume_number',
    message0: '造型编号',
    output: 'Number',
    colour: COLORS.looks,
    tooltip: '返回当前造型编号',
  },
];

// ============================================
// 控制类积木 (13个) - 黄色
// ============================================
export const controlBlocks = [
  // 32. 等待X秒
  {
    type: 'control_wait',
    message0: '等待 %1 秒',
    args0: [
      { type: 'input_value', name: 'SECONDS', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.control,
    tooltip: '等待指定秒数',
  },
  // 33. 重复执行X次
  {
    type: 'control_repeat',
    message0: '重复执行 %1 次',
    args0: [
      { type: 'input_value', name: 'TIMES', check: 'Number' },
    ],
    message1: '%1',
    args1: [{ type: 'input_statement', name: 'DO' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.control,
    tooltip: '重复执行指定次数',
  },
  // 34. 重复无限次
  {
    type: 'control_forever',
    message0: '重复无限次',
    message1: '%1',
    args1: [{ type: 'input_statement', name: 'DO' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.control,
    tooltip: '无限循环执行',
  },
  // 35. 如果那么
  {
    type: 'control_if',
    message0: '如果 %1 那么',
    args0: [{ type: 'input_value', name: 'CONDITION', check: 'Boolean' }],
    message1: '%1',
    args1: [{ type: 'input_statement', name: 'DO' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.control,
    tooltip: '条件判断',
  },
  // 36. 如果那么否则
  {
    type: 'control_if_else',
    message0: '如果 %1 那么',
    args0: [{ type: 'input_value', name: 'CONDITION', check: 'Boolean' }],
    message1: '%1',
    args1: [{ type: 'input_statement', name: 'DO' }],
    message2: '否则',
    message3: '%1',
    args3: [{ type: 'input_statement', name: 'ELSE' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.control,
    tooltip: '条件判断，可执行否则分支',
  },
  // 37. 等待直到
  {
    type: 'control_wait_until',
    message0: '等待直到 %1',
    args0: [{ type: 'input_value', name: 'CONDITION', check: 'Boolean' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.control,
    tooltip: '等待条件满足',
  },
  // 38. 重复直到
  {
    type: 'control_repeat_until',
    message0: '重复直到 %1',
    args0: [{ type: 'input_value', name: 'CONDITION', check: 'Boolean' }],
    message1: '%1',
    args1: [{ type: 'input_statement', name: 'DO' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.control,
    tooltip: '重复执行直到条件满足',
  },
  // 39. 停止
  {
    type: 'control_stop',
    message0: '停止 %1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'STOP_OPTION',
        options: [
          ['全部', 'all'],
          ['这个脚本', 'this script'],
          ['其他角色的脚本', 'other scripts in sprite'],
        ],
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.control,
    tooltip: '停止执行',
  },
  // 40. 当作为克隆体启动时
  {
    type: 'control_start_as_clone',
    message0: '当作为克隆体启动时',
    nextStatement: null,
    colour: COLORS.control,
    tooltip: '克隆体启动时触发',
  },
  // 41. 克隆
  {
    type: 'control_create_clone',
    message0: '克隆 %1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'CLONE_OPTION',
        options: [
          ['自己', 'myself'],
        ],
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.control,
    tooltip: '创建一个克隆体',
  },
  // 42. 删除此克隆体
  {
    type: 'control_delete_clone',
    message0: '删除此克隆体',
    previousStatement: null,
    colour: COLORS.control,
    tooltip: '删除当前克隆体',
  },
  // 43. 广播
  {
    type: 'control_broadcast',
    message0: '广播 %1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'BROADCAST_OPTION',
        options: [
          ['消息1', 'message1'],
          ['消息2', 'message2'],
        ],
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.control,
    tooltip: '广播消息',
  },
  // 44. 广播并等待
  {
    type: 'control_broadcast_wait',
    message0: '广播 %1 并等待',
    args0: [
      {
        type: 'field_dropdown',
        name: 'BROADCAST_OPTION',
        options: [
          ['消息1', 'message1'],
          ['消息2', 'message2'],
        ],
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.control,
    tooltip: '广播消息并等待所有处理完成',
  },
];

// ============================================
// 事件类积木 (14个) - 棕色
// ============================================
export const eventBlocks = [
  // 45. 当绿旗被点击
  {
    type: 'event_whenflagclicked',
    message0: '当 %1 被点击',
    args0: [
      {
        type: 'field_image',
        src: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0iIzIyYzU1ZSI+PHBhdGggZD0iTTEyIDJDNi40OCAyIDIgNi40OCAyIDEyczQuNDggMTAgMTAgMTAgMTAtNC40OCAxMC0xMFMxNy41MiAyIDEyIDJ6bS0yIDE0LjV2LTlsNyA0LjUtNyA0LjV6Ii8+PC9zdmc+',
        width: 24,
        height: 24,
        alt: '绿旗',
      },
    ],
    nextStatement: null,
    colour: COLORS.event,
    tooltip: '当点击绿旗时开始执行',
  },
  // 46. 当按下某键
  {
    type: 'event_whenkeypressed',
    message0: '当按下 %1 键',
    args0: [
      {
        type: 'field_dropdown',
        name: 'KEY_OPTION',
        options: [
          ['空格', 'space'],
          ['上箭头', 'up'],
          ['下箭头', 'down'],
          ['左箭头', 'left'],
          ['右箭头', 'right'],
          ['任意', 'any'],
          ['a', 'a'],
          ['b', 'b'],
          ['c', 'c'],
        ],
      },
    ],
    nextStatement: null,
    colour: COLORS.event,
    tooltip: '当按下指定键时触发',
  },
  // 47. 当角色被点击
  {
    type: 'event_whenthisspriteclicked',
    message0: '当角色被点击',
    nextStatement: null,
    colour: COLORS.event,
    tooltip: '当点击此角色时触发',
  },
  // 48. 当舞台被点击
  {
    type: 'event_whenstageclicked',
    message0: '当舞台被点击',
    nextStatement: null,
    colour: COLORS.event,
    tooltip: '当点击3D场景时触发',
  },
  // 49. 当响度大于
  {
    type: 'event_whengreaterthan',
    message0: '当 %1 > %2',
    args0: [
      {
        type: 'field_dropdown',
        name: 'WHENGREATERTHANMENU',
        options: [
          ['响度', 'LOUDNESS'],
          ['计时器', 'TIMER'],
        ],
      },
      { type: 'input_value', name: 'VALUE', check: 'Number' },
    ],
    nextStatement: null,
    colour: COLORS.event,
    tooltip: '当监测值超过阈值时触发',
  },
  // 50. 当背景切换到
  {
    type: 'event_whenbackdropswitchesto',
    message0: '当背景切换到 %1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'BACKDROP',
        options: [
          ['背景1', 'backdrop1'],
          ['背景2', 'backdrop2'],
        ],
      },
    ],
    nextStatement: null,
    colour: COLORS.event,
    tooltip: '当背景切换时触发',
  },
  // 51. 当接收到消息
  {
    type: 'event_whenbroadcastreceived',
    message0: '当接收到 %1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'BROADCAST_OPTION',
        options: [
          ['消息1', 'message1'],
          ['消息2', 'message2'],
        ],
      },
    ],
    nextStatement: null,
    colour: COLORS.event,
    tooltip: '当接收到广播消息时触发',
  },
  // 52. 当计时器大于
  {
    type: 'event_whentimer',
    message0: '当计时器 > %1',
    args0: [
      { type: 'input_value', name: 'VALUE', check: 'Number' },
    ],
    nextStatement: null,
    colour: COLORS.event,
    tooltip: '当计时器超过指定值时触发',
  },
  // 53. 当距离小于
  {
    type: 'event_when_distance',
    message0: '当距离 %1 < %2',
    args0: [
      { type: 'input_value', name: 'TARGET', check: 'String' },
      { type: 'input_value', name: 'DISTANCE', check: 'Number' },
    ],
    nextStatement: null,
    colour: COLORS.event,
    tooltip: '当与目标的距离小于指定值时触发',
  },
  // 54. 当碰撞到
  {
    type: 'event_when_collision',
    message0: '当碰撞到 %1',
    args0: [
      { type: 'input_value', name: 'TARGET', check: 'String' },
    ],
    nextStatement: null,
    colour: COLORS.event,
    tooltip: '当与其他角色发生碰撞时触发',
  },
  // 55. 当接近
  {
    type: 'event_when_proximity',
    message0: '当接近 %1 < %2',
    args0: [
      { type: 'input_value', name: 'TARGET', check: 'String' },
      { type: 'input_value', name: 'DISTANCE', check: 'Number' },
    ],
    nextStatement: null,
    colour: COLORS.event,
    tooltip: '当接近指定对象时触发',
  },
  // 56. 当场景加载完成
  {
    type: 'event_when_sceneloaded',
    message0: '当场景加载完成',
    nextStatement: null,
    colour: COLORS.event,
    tooltip: '当3D场景加载完成时触发',
  },
  // 57. 当程序启动
  {
    type: 'event_when_start',
    message0: '当程序启动',
    nextStatement: null,
    colour: COLORS.event,
    tooltip: '程序启动时触发',
  },
  // 58. 当程序停止
  {
    type: 'event_when_stop',
    message0: '当程序停止',
    nextStatement: null,
    colour: COLORS.event,
    tooltip: '程序停止时触发',
  },
];

// ============================================
// 侦测类积木（里程碑2最小补充：用于事件目标选择）
// ============================================
export const sensingBlocks = [
  {
    type: 'sensing_sprite_name',
    message0: '对象名 %1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'SPRITE',
        options: getSpriteNameOptions(),
      },
    ],
    output: 'String',
    colour: COLORS.sensing,
    tooltip: '返回选中的对象/角色名称',
  },
  {
    type: 'sensing_last_clicked_sprite_name',
    message0: '最近点击的对象名',
    output: 'String',
    colour: COLORS.sensing,
    tooltip: '返回最近一次在3D场景中点击到的对象名称（无则为空字符串）',
  },
  {
    type: 'sensing_last_stage_click_time',
    message0: '上次点击舞台的时间(ms)',
    output: 'Number',
    colour: COLORS.sensing,
    tooltip: '返回最近一次点击舞台时的时间戳（performance.now，未点击过为0）',
  },
  // Phase3（子集）：询问/回答、键鼠、计时器、响度
  {
    type: 'sensing_askandwait',
    message0: '询问 %1 并等待',
    args0: [{ type: 'input_value', name: 'QUESTION', check: 'String' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.sensing,
    tooltip: '弹出询问并等待用户输入',
  },
  {
    type: 'sensing_answer',
    message0: '回答',
    output: 'String',
    colour: COLORS.sensing,
    tooltip: '返回最近一次询问的回答',
  },
  {
    type: 'sensing_keypressed',
    message0: '按下 %1 键？',
    args0: [
      {
        type: 'field_dropdown',
        name: 'KEY',
        options: [
          ['空格', 'space'],
          ['上箭头', 'up'],
          ['下箭头', 'down'],
          ['左箭头', 'left'],
          ['右箭头', 'right'],
          ['任意', 'any'],
          ['a', 'a'],
          ['b', 'b'],
          ['c', 'c'],
        ],
      },
    ],
    output: 'Boolean',
    colour: COLORS.sensing,
    tooltip: '检测指定按键是否按下',
  },
  {
    type: 'sensing_mousedown',
    message0: '鼠标按下？',
    output: 'Boolean',
    colour: COLORS.sensing,
    tooltip: '检测鼠标是否处于按下状态',
  },
  {
    type: 'sensing_mousex',
    message0: '鼠标的x坐标',
    output: 'Number',
    colour: COLORS.sensing,
    tooltip: '返回鼠标 x（屏幕像素）',
  },
  {
    type: 'sensing_mousey',
    message0: '鼠标的y坐标',
    output: 'Number',
    colour: COLORS.sensing,
    tooltip: '返回鼠标 y（屏幕像素）',
  },
  {
    type: 'sensing_timer',
    message0: '计时器',
    output: 'Number',
    colour: COLORS.sensing,
    tooltip: '返回计时器秒数',
  },
  {
    type: 'sensing_resettimer',
    message0: '计时器归零',
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.sensing,
    tooltip: '重置计时器',
  },
  {
    type: 'sensing_loudness',
    message0: '响度',
    output: 'Number',
    colour: COLORS.sensing,
    tooltip: '返回当前响度（0~100，若不可用则为0）',
  },
  // Phase3：补齐侦测剩余（最小可用）
  {
    type: 'sensing_touchingobject',
    message0: '碰到 %1？',
    args0: [
      { type: 'field_dropdown', name: 'TARGET', options: getSpriteNameOptions() },
    ],
    output: 'Boolean',
    colour: COLORS.sensing,
    tooltip: '检测是否碰到指定对象（AABB/包围球）',
  },
  {
    type: 'sensing_distanceto',
    message0: '到 %1 的距离',
    args0: [
      {
        type: 'field_dropdown',
        name: 'TARGET',
        options: [
          ['鼠标指针', '_mouse_'],
          ...getSpriteNameOptions(),
        ],
      },
    ],
    output: 'Number',
    colour: COLORS.sensing,
    tooltip: '计算到目标的距离（鼠标暂用屏幕距离近似）',
  },
  {
    type: 'sensing_of',
    message0: '%1 的 %2',
    args0: [
      { type: 'field_dropdown', name: 'OBJECT', options: getSpriteNameOptions() },
      { type: 'field_dropdown', name: 'PROPERTY', options: [['x坐标', 'x'], ['y坐标', 'y'], ['z坐标', 'z']] },
    ],
    output: 'Number',
    colour: COLORS.sensing,
    tooltip: '读取对象坐标属性',
  },
  {
    type: 'sensing_current',
    message0: '当前 %1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'PART',
        options: [
          ['秒', 'second'],
          ['分', 'minute'],
          ['时', 'hour'],
          ['日', 'day'],
          ['月', 'month'],
          ['年', 'year'],
          ['星期', 'weekday'],
        ],
      },
    ],
    output: 'Number',
    colour: COLORS.sensing,
    tooltip: '读取当前时间',
  },
  {
    type: 'sensing_dayssince2000',
    message0: '2000年至今的天数',
    output: 'Number',
    colour: COLORS.sensing,
    tooltip: '从 2000-01-01 到今天的天数',
  },
  {
    type: 'sensing_username',
    message0: '用户名',
    output: 'String',
    colour: COLORS.sensing,
    tooltip: '用户名（最小可用：localStorage/guest）',
  },
  {
    type: 'sensing_loud',
    message0: '响度？',
    output: 'Boolean',
    colour: COLORS.sensing,
    tooltip: '响度是否大于阈值（>10）',
  },
  {
    type: 'sensing_setdragmode',
    message0: '将拖拽模式设为 %1',
    args0: [{ type: 'field_dropdown', name: 'MODE', options: [['可拖动', 'draggable'], ['不可拖动', 'not draggable']] }],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.sensing,
    tooltip: '设置拖拽模式（最小可用：存储状态）',
  },
  {
    type: 'sensing_touchingcolor',
    message0: '碰到颜色 %1？',
    args0: [{ type: 'field_colour', name: 'COLOR', colour: '#ff0000' }],
    output: 'Boolean',
    colour: COLORS.sensing,
    tooltip: '（降级）暂不支持像素取色，返回 false',
  },
  {
    type: 'sensing_coloristouchingcolor',
    message0: '颜色 %1 碰到 %2？',
    args0: [
      { type: 'field_colour', name: 'COLOR1', colour: '#ff0000' },
      { type: 'field_colour', name: 'COLOR2', colour: '#00ff00' },
    ],
    output: 'Boolean',
    colour: COLORS.sensing,
    tooltip: '（降级）暂不支持像素取色，返回 false',
  },
  {
    type: 'sensing_videoon',
    message0: '视频 %1 于 %2',
    args0: [
      { type: 'field_dropdown', name: 'WHAT', options: [['运动', 'motion'], ['方向', 'direction']] },
      { type: 'field_dropdown', name: 'WHERE', options: [['角色', 'sprite'], ['舞台', 'stage']] },
    ],
    output: 'Number',
    colour: COLORS.sensing,
    tooltip: '（降级）暂不支持摄像头，返回 0',
  },
];

// ============================================
// Phase3：变量/列表积木（13个）- 橙色
// ============================================
export const variableBlocks = [
  {
    type: 'variables_set',
    message0: '将 %1 设为 %2',
    args0: [
      { type: 'field_input', name: 'VAR', text: 'myVar' },
      { type: 'input_value', name: 'VALUE' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.variables,
    tooltip: '变量赋值',
  },
  {
    type: 'variables_change',
    message0: '将 %1 增加 %2',
    args0: [
      { type: 'field_input', name: 'VAR', text: 'myVar' },
      { type: 'input_value', name: 'DELTA', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.variables,
    tooltip: '变量增减',
  },
  {
    type: 'variables_get',
    message0: '%1',
    args0: [{ type: 'field_input', name: 'VAR', text: 'myVar' }],
    output: null,
    colour: COLORS.variables,
    tooltip: '变量读取',
  },
  {
    type: 'variables_show',
    message0: '显示变量 %1',
    args0: [{ type: 'field_input', name: 'VAR', text: 'myVar' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.variables,
    tooltip: '（占位）变量监视器：后续接 UI',
  },
  {
    type: 'variables_hide',
    message0: '隐藏变量 %1',
    args0: [{ type: 'field_input', name: 'VAR', text: 'myVar' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.variables,
    tooltip: '（占位）隐藏变量监视器：后续接 UI',
  },
  {
    type: 'lists_create_with',
    message0: '建立列表 %1',
    args0: [{ type: 'field_input', name: 'LIST', text: 'list' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.variables,
    tooltip: '建立空列表',
  },
  {
    type: 'lists_add',
    message0: '将 %1 加入 %2',
    args0: [
      { type: 'input_value', name: 'ITEM' },
      { type: 'field_input', name: 'LIST', text: 'list' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.variables,
    tooltip: '列表添加',
  },
  {
    type: 'lists_delete',
    message0: '删除 %1 的第 %2 项',
    args0: [
      { type: 'field_input', name: 'LIST', text: 'list' },
      { type: 'input_value', name: 'INDEX', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.variables,
    tooltip: '列表删除（1-based）',
  },
  {
    type: 'lists_insert',
    message0: '在 %1 的第 %2 项前插入 %3',
    args0: [
      { type: 'field_input', name: 'LIST', text: 'list' },
      { type: 'input_value', name: 'INDEX', check: 'Number' },
      { type: 'input_value', name: 'ITEM' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.variables,
    tooltip: '列表插入（1-based）',
  },
  {
    type: 'lists_replace',
    message0: '将 %1 的第 %2 项替换为 %3',
    args0: [
      { type: 'field_input', name: 'LIST', text: 'list' },
      { type: 'input_value', name: 'INDEX', check: 'Number' },
      { type: 'input_value', name: 'ITEM' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLORS.variables,
    tooltip: '列表替换（1-based）',
  },
  {
    type: 'lists_get',
    message0: '%1 的第 %2 项',
    args0: [
      { type: 'field_input', name: 'LIST', text: 'list' },
      { type: 'input_value', name: 'INDEX', check: 'Number' },
    ],
    output: null,
    colour: COLORS.variables,
    tooltip: '列表读取（1-based）',
  },
  {
    type: 'lists_length',
    message0: '%1 的长度',
    args0: [{ type: 'field_input', name: 'LIST', text: 'list' }],
    output: 'Number',
    colour: COLORS.variables,
    tooltip: '列表长度',
  },
  {
    type: 'lists_contains',
    message0: '%1 包含 %2？',
    args0: [
      { type: 'field_input', name: 'LIST', text: 'list' },
      { type: 'input_value', name: 'ITEM' },
    ],
    output: 'Boolean',
    colour: COLORS.variables,
    tooltip: '列表包含检测（严格相等）',
  },
];

// 运算类积木（基础）
export const operatorBlocks = [
  // 加法
  {
    type: 'operator_add',
    message0: '%1 + %2',
    args0: [
      { type: 'input_value', name: 'NUM1', check: 'Number' },
      { type: 'input_value', name: 'NUM2', check: 'Number' },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '返回两个数的和',
  },
  // 减法
  {
    type: 'operator_subtract',
    message0: '%1 - %2',
    args0: [
      { type: 'input_value', name: 'NUM1', check: 'Number' },
      { type: 'input_value', name: 'NUM2', check: 'Number' },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '返回两个数的差',
  },
  // 乘法
  {
    type: 'operator_multiply',
    message0: '%1 * %2',
    args0: [
      { type: 'input_value', name: 'NUM1', check: 'Number' },
      { type: 'input_value', name: 'NUM2', check: 'Number' },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '返回两个数的乘积',
  },
  // 除法
  {
    type: 'operator_divide',
    message0: '%1 / %2',
    args0: [
      { type: 'input_value', name: 'NUM1', check: 'Number' },
      { type: 'input_value', name: 'NUM2', check: 'Number' },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '返回两个数的商',
  },
  // 随机数
  {
    type: 'operator_random',
    message0: '在 %1 和 %2 之间取随机数',
    args0: [
      { type: 'input_value', name: 'FROM', check: 'Number' },
      { type: 'input_value', name: 'TO', check: 'Number' },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '返回指定范围内的随机数',
  },
  // 比较 - 大于
  {
    type: 'operator_gt',
    message0: '%1 > %2',
    args0: [
      { type: 'input_value', name: 'OPERAND1' },
      { type: 'input_value', name: 'OPERAND2' },
    ],
    output: 'Boolean',
    colour: COLORS.operators,
    tooltip: '第一个数是否大于第二个数',
  },
  // 比较 - 小于
  {
    type: 'operator_lt',
    message0: '%1 < %2',
    args0: [
      { type: 'input_value', name: 'OPERAND1' },
      { type: 'input_value', name: 'OPERAND2' },
    ],
    output: 'Boolean',
    colour: COLORS.operators,
    tooltip: '第一个数是否小于第二个数',
  },
  // 比较 - 等于
  {
    type: 'operator_equals',
    message0: '%1 = %2',
    args0: [
      { type: 'input_value', name: 'OPERAND1' },
      { type: 'input_value', name: 'OPERAND2' },
    ],
    output: 'Boolean',
    colour: COLORS.operators,
    tooltip: '两个值是否相等',
  },
  // 逻辑与
  {
    type: 'operator_and',
    message0: '%1 且 %2',
    args0: [
      { type: 'input_value', name: 'OPERAND1', check: 'Boolean' },
      { type: 'input_value', name: 'OPERAND2', check: 'Boolean' },
    ],
    output: 'Boolean',
    colour: COLORS.operators,
    tooltip: '两个条件是否都为真',
  },
  // 逻辑或
  {
    type: 'operator_or',
    message0: '%1 或 %2',
    args0: [
      { type: 'input_value', name: 'OPERAND1', check: 'Boolean' },
      { type: 'input_value', name: 'OPERAND2', check: 'Boolean' },
    ],
    output: 'Boolean',
    colour: COLORS.operators,
    tooltip: '两个条件是否至少有一个为真',
  },
  // 逻辑非
  {
    type: 'operator_not',
    message0: '不成立 %1',
    args0: [
      { type: 'input_value', name: 'OPERAND', check: 'Boolean' },
    ],
    output: 'Boolean',
    colour: COLORS.operators,
    tooltip: '条件是否不成立',
  },
];

// ============================================
// Phase3：运算/文本/逻辑（25个）- 深绿
// ============================================
export const phase3OperatorBlocks = [
  {
    type: 'math_number',
    message0: '%1',
    args0: [{ type: 'field_number', name: 'NUM', value: 0 }],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '数字',
  },
  {
    type: 'math_arithmetic',
    message0: '%1 %2 %3',
    args0: [
      { type: 'input_value', name: 'A', check: 'Number' },
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['+', 'ADD'],
          ['-', 'MINUS'],
          ['×', 'MULTIPLY'],
          ['÷', 'DIVIDE'],
        ],
      },
      { type: 'input_value', name: 'B', check: 'Number' },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '四则运算',
  },
  {
    type: 'math_single',
    message0: '%1(%2)',
    args0: [
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['sqrt', 'SQRT'],
          ['abs', 'ABS'],
          ['ln', 'LN'],
          ['log10', 'LOG10'],
          ['exp', 'EXP'],
          ['10^', 'POW10'],
        ],
      },
      { type: 'input_value', name: 'NUM', check: 'Number' },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '单参数数学函数',
  },
  {
    type: 'math_trig',
    message0: '%1(%2°)',
    args0: [
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['sin', 'SIN'],
          ['cos', 'COS'],
          ['tan', 'TAN'],
          ['asin', 'ASIN'],
          ['acos', 'ACOS'],
          ['atan', 'ATAN'],
        ],
      },
      { type: 'input_value', name: 'NUM', check: 'Number' },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '三角函数（角度制）',
  },
  {
    type: 'math_constant',
    message0: '%1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'CONSTANT',
        options: [
          ['π', 'PI'],
          ['e', 'E'],
        ],
      },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '数学常数',
  },
  {
    type: 'math_number_property',
    message0: '%1 是 %2？',
    args0: [
      { type: 'input_value', name: 'NUM', check: 'Number' },
      {
        type: 'field_dropdown',
        name: 'PROP',
        options: [
          ['偶数', 'EVEN'],
          ['奇数', 'ODD'],
          ['整数', 'WHOLE'],
          ['正数', 'POSITIVE'],
          ['负数', 'NEGATIVE'],
        ],
      },
    ],
    output: 'Boolean',
    colour: COLORS.operators,
    tooltip: '数字属性判断',
  },
  {
    type: 'math_round',
    message0: '%1 %2',
    args0: [
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['四舍五入', 'ROUND'],
          ['向上取整', 'CEIL'],
          ['向下取整', 'FLOOR'],
        ],
      },
      { type: 'input_value', name: 'NUM', check: 'Number' },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '舍入函数',
  },
  {
    type: 'math_mod',
    message0: '%1 mod %2',
    args0: [
      { type: 'input_value', name: 'DIVIDEND', check: 'Number' },
      { type: 'input_value', name: 'DIVISOR', check: 'Number' },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '取模',
  },
  {
    type: 'math_constrain',
    message0: '限制(%1, %2, %3)',
    args0: [
      { type: 'input_value', name: 'VALUE', check: 'Number' },
      { type: 'input_value', name: 'LOW', check: 'Number' },
      { type: 'input_value', name: 'HIGH', check: 'Number' },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '范围限制',
  },
  {
    type: 'math_random_int',
    message0: '在(%1)到(%2)间随机整数',
    args0: [
      { type: 'input_value', name: 'FROM', check: 'Number' },
      { type: 'input_value', name: 'TO', check: 'Number' },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '随机整数',
  },
  {
    type: 'math_random_float',
    message0: '随机小数',
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '0~1 随机小数',
  },
  {
    type: 'math_atan2',
    message0: 'atan2(y:%1, x:%2)',
    args0: [
      { type: 'input_value', name: 'Y', check: 'Number' },
      { type: 'input_value', name: 'X', check: 'Number' },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '反正切 atan2（返回角度）',
  },
  {
    type: 'math_log',
    message0: 'ln(%1)',
    args0: [{ type: 'input_value', name: 'NUM', check: 'Number' }],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '自然对数',
  },
  {
    type: 'math_pow',
    message0: '%1 ^ %2',
    args0: [
      { type: 'input_value', name: 'A', check: 'Number' },
      { type: 'input_value', name: 'B', check: 'Number' },
    ],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '幂运算',
  },
  {
    type: 'math_is_finite',
    message0: '%1 有限？',
    args0: [{ type: 'input_value', name: 'NUM', check: 'Number' }],
    output: 'Boolean',
    colour: COLORS.operators,
    tooltip: 'Number.isFinite',
  },
  {
    type: 'math_is_nan',
    message0: '%1 是 NaN？',
    args0: [{ type: 'input_value', name: 'NUM', check: 'Number' }],
    output: 'Boolean',
    colour: COLORS.operators,
    tooltip: 'Number.isNaN',
  },
  {
    type: 'logic_compare',
    message0: '%1 %2 %3',
    args0: [
      { type: 'input_value', name: 'A' },
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['=', 'EQ'],
          ['≠', 'NEQ'],
          ['<', 'LT'],
          ['≤', 'LTE'],
          ['>', 'GT'],
          ['≥', 'GTE'],
        ],
      },
      { type: 'input_value', name: 'B' },
    ],
    output: 'Boolean',
    colour: COLORS.operators,
    tooltip: '比较运算',
  },
  {
    type: 'logic_operation',
    message0: '%1 %2 %3',
    args0: [
      { type: 'input_value', name: 'A', check: 'Boolean' },
      { type: 'field_dropdown', name: 'OP', options: [['且', 'AND'], ['或', 'OR']] },
      { type: 'input_value', name: 'B', check: 'Boolean' },
    ],
    output: 'Boolean',
    colour: COLORS.operators,
    tooltip: '逻辑运算',
  },
  {
    type: 'logic_negate',
    message0: '不 %1',
    args0: [{ type: 'input_value', name: 'BOOL', check: 'Boolean' }],
    output: 'Boolean',
    colour: COLORS.operators,
    tooltip: '逻辑非',
  },
  {
    type: 'logic_boolean',
    message0: '%1',
    args0: [{ type: 'field_dropdown', name: 'BOOL', options: [['true', 'TRUE'], ['false', 'FALSE']] }],
    output: 'Boolean',
    colour: COLORS.operators,
    tooltip: '布尔值',
  },
  {
    type: 'logic_null',
    message0: 'null',
    output: null,
    colour: COLORS.operators,
    tooltip: '空值',
  },
  {
    type: 'logic_ternary',
    message0: '如果 %1 那么 %2 否则 %3',
    args0: [
      { type: 'input_value', name: 'IF', check: 'Boolean' },
      { type: 'input_value', name: 'THEN' },
      { type: 'input_value', name: 'ELSE' },
    ],
    output: null,
    colour: COLORS.operators,
    tooltip: '三元运算',
  },
  {
    type: 'text',
    message0: '%1',
    args0: [{ type: 'field_input', name: 'TEXT', text: 'hello' }],
    output: 'String',
    colour: COLORS.operators,
    tooltip: '文本',
  },
  {
    type: 'text_join',
    message0: '连接 %1 %2',
    args0: [
      { type: 'input_value', name: 'A' },
      { type: 'input_value', name: 'B' },
    ],
    output: 'String',
    colour: COLORS.operators,
    tooltip: '字符串连接',
  },
  {
    type: 'text_length',
    message0: '%1 的长度',
    args0: [{ type: 'input_value', name: 'VALUE' }],
    output: 'Number',
    colour: COLORS.operators,
    tooltip: '字符串长度',
  },
];

// ============================================
// Phase3：3D扩展（18个）- 青色
// ============================================
export const blocks3DExtended = [
  { type: '3d_set_gravity', message0: '设置重力 %1', args0: [{ type: 'input_value', name: 'G', check: 'Number' }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '设置物理重力' },
  { type: '3d_enable_physics', message0: '启用物理 %1', args0: [{ type: 'field_dropdown', name: 'ENABLED', options: [['是', 'true'], ['否', 'false']] }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '启用/禁用物理' },
  { type: '3d_set_bounciness', message0: '设置弹力 %1', args0: [{ type: 'input_value', name: 'V', check: 'Number' }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '设置弹力(0~1)' },
  { type: '3d_set_friction', message0: '设置摩擦力 %1', args0: [{ type: 'input_value', name: 'V', check: 'Number' }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '设置摩擦力(0~1)' },
  { type: '3d_apply_force', message0: '施加力 x:%1 y:%2 z:%3', args0: [{ type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'Z', check: 'Number' }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '对角色施加力' },
  { type: '3d_set_mass', message0: '设置质量 %1', args0: [{ type: 'input_value', name: 'M', check: 'Number' }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '设置质量' },
  { type: '3d_set_rigidbody', message0: '设为刚体 %1', args0: [{ type: 'field_dropdown', name: 'ENABLED', options: [['是', 'true'], ['否', 'false']] }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '刚体开关' },
  { type: '3d_set_trigger', message0: '设为触发器 %1', args0: [{ type: 'field_dropdown', name: 'ENABLED', options: [['是', 'true'], ['否', 'false']] }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '触发器（无碰撞响应）' },
  { type: '3d_camera_follow', message0: '摄像机跟随 %1', args0: [{ type: 'field_dropdown', name: 'TARGET', options: getSpriteNameOptions() }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '（占位）摄像机跟随' },
  { type: '3d_switch_view', message0: '切换视角 %1', args0: [{ type: 'field_dropdown', name: 'VIEW', options: [['第一人称', 'fp'], ['第三人称', 'tp']] }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '（占位）切换视角' },
  { type: '3d_create_particles', message0: '创建粒子 %1 数量 %2', args0: [{ type: 'field_dropdown', name: 'TYPE', options: [['火花', 'spark'], ['烟雾', 'smoke']] }, { type: 'input_value', name: 'COUNT', check: 'Number' }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '（占位）创建粒子' },
  { type: '3d_play_animation', message0: '播放动画 %1', args0: [{ type: 'field_input', name: 'ANIM', text: 'walk' }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '（占位）播放动画' },
  { type: '3d_stop_animation', message0: '停止动画', previousStatement: null, nextStatement: null, colour: 180, tooltip: '（占位）停止动画' },
  { type: '3d_set_material', message0: '设置材质 %1', args0: [{ type: 'field_dropdown', name: 'MAT', options: [['金属', 'metal'], ['塑料', 'plastic']] }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '（占位）设置材质' },
  { type: '3d_add_light', message0: '添加光源 %1', args0: [{ type: 'field_dropdown', name: 'LIGHT', options: [['点光源', 'point'], ['方向光', 'dir']] }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '（占位）添加光源' },
  { type: '3d_set_shadow', message0: '设置阴影 %1', args0: [{ type: 'field_dropdown', name: 'ENABLED', options: [['是', 'true'], ['否', 'false']] }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '（占位）阴影开关' },
  { type: '3d_play_3d_sound', message0: '播放3D音效 %1 x:%2 y:%3 z:%4', args0: [{ type: 'field_input', name: 'SOUND', text: 'beep' }, { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }, { type: 'input_value', name: 'Z', check: 'Number' }], previousStatement: null, nextStatement: null, colour: 180, tooltip: '（占位）播放3D音效' },
  { type: '3d_raycast', message0: '射线检测 从 x:%1 y:%2 z:%3 到 x:%4 y:%5 z:%6', args0: [{ type: 'input_value', name: 'SX', check: 'Number' }, { type: 'input_value', name: 'SY', check: 'Number' }, { type: 'input_value', name: 'SZ', check: 'Number' }, { type: 'input_value', name: 'EX', check: 'Number' }, { type: 'input_value', name: 'EY', check: 'Number' }, { type: 'input_value', name: 'EZ', check: 'Number' }], output: 'Boolean', colour: 180, tooltip: '物理射线检测' },
];

// ============================================
// 注册所有积木
// ============================================
export function registerBlocks() {
  const allBlocks = [
    ...motionBlocks,
    ...looksBlocks,
    ...controlBlocks,
    ...eventBlocks,
    ...sensingBlocks,
    ...operatorBlocks,
    ...phase3OperatorBlocks,
    ...variableBlocks,
    ...blocks3DExtended,
  ];
  
  allBlocks.forEach((blockDef) => {
    Blockly.Blocks[blockDef.type] = {
      init: function() {
        this.jsonInit(blockDef);
      },
    };
  });
}

// ============================================
// 代码生成器
// ============================================
export function initCodeGenerators() {
  // --------------- 运动类（__player：角色/移动 API）---------------
  javascriptGenerator.forBlock['motion_move_forward'] = function(block: Blockly.Block) {
    const steps = javascriptGenerator.valueToCode(block, 'STEPS', Order.ATOMIC) || '10';
    return withTrace(block, `${playerAwait('moveForward', steps)}\n`);
  };

  javascriptGenerator.forBlock['motion_move_backward'] = function(block: Blockly.Block) {
    const steps = javascriptGenerator.valueToCode(block, 'STEPS', Order.ATOMIC) || '10';
    return withTrace(block, `${playerAwait('moveBackward', steps)}\n`);
  };

  javascriptGenerator.forBlock['motion_turn_left'] = function(block: Blockly.Block) {
    const degrees = javascriptGenerator.valueToCode(block, 'DEGREES', Order.ATOMIC) || '15';
    return withTrace(block, `${playerAwait('turnLeft', degrees)}\n`);
  };

  javascriptGenerator.forBlock['motion_turn_right'] = function(block: Blockly.Block) {
    const degrees = javascriptGenerator.valueToCode(block, 'DEGREES', Order.ATOMIC) || '15';
    return withTrace(block, `${playerAwait('turnRight', degrees)}\n`);
  };

  javascriptGenerator.forBlock['motion_move_in_3d'] = function(block: Blockly.Block) {
    const x = javascriptGenerator.valueToCode(block, 'X', Order.ATOMIC) || '0';
    const y = javascriptGenerator.valueToCode(block, 'Y', Order.ATOMIC) || '0';
    const z = javascriptGenerator.valueToCode(block, 'Z', Order.ATOMIC) || '0';
    return withTrace(block, `${playerAwait('moveIn3D', `${x}, ${y}, ${z}`)}\n`);
  };

  javascriptGenerator.forBlock['motion_jump'] = function(block: Blockly.Block) {
    const height = javascriptGenerator.valueToCode(block, 'HEIGHT', Order.ATOMIC) || '2';
    return withTrace(block, `${playerAwait('jump', height)}\n`);
  };

  javascriptGenerator.forBlock['motion_go_to_random'] = function(block: Blockly.Block) {
    return withTrace(block, `${playerAwait('goToRandom', '')}\n`);
  };

  javascriptGenerator.forBlock['motion_go_to_x_y'] = function(block: Blockly.Block) {
    const x = javascriptGenerator.valueToCode(block, 'X', Order.ATOMIC) || '0';
    const y = javascriptGenerator.valueToCode(block, 'Y', Order.ATOMIC) || '0';
    return withTrace(block, `${playerAwait('goToXY', `${x}, ${y}`)}\n`);
  };

  javascriptGenerator.forBlock['motion_glide_to'] = function(block: Blockly.Block) {
    const seconds = javascriptGenerator.valueToCode(block, 'SECONDS', Order.ATOMIC) || '1';
    const x = javascriptGenerator.valueToCode(block, 'X', Order.ATOMIC) || '0';
    const y = javascriptGenerator.valueToCode(block, 'Y', Order.ATOMIC) || '0';
    return withTrace(block, `${playerAwait('glideTo', `${seconds}, ${x}, ${y}`)}\n`);
  };

  javascriptGenerator.forBlock['motion_point_in_direction'] = function(block: Blockly.Block) {
    const direction = javascriptGenerator.valueToCode(block, 'DIRECTION', Order.ATOMIC) || '90';
    return withTrace(block, `${playerAwait('pointInDirection', direction)}\n`);
  };

  javascriptGenerator.forBlock['motion_point_towards'] = function(block: Blockly.Block) {
    const target = block.getFieldValue('TARGET');
    return withTrace(block, `${playerAwait('pointTowards', `'${target}'`)}\n`);
  };

  javascriptGenerator.forBlock['motion_change_x_by'] = function(block: Blockly.Block) {
    const dx = javascriptGenerator.valueToCode(block, 'DX', Order.ATOMIC) || '0';
    return withTrace(block, `${playerAwait('changeXBy', dx)}\n`);
  };

  javascriptGenerator.forBlock['motion_change_y_by'] = function(block: Blockly.Block) {
    const dy = javascriptGenerator.valueToCode(block, 'DY', Order.ATOMIC) || '0';
    return withTrace(block, `${playerAwait('changeYBy', dy)}\n`);
  };

  javascriptGenerator.forBlock['motion_set_x_to'] = function(block: Blockly.Block) {
    const x = javascriptGenerator.valueToCode(block, 'X', Order.ATOMIC) || '0';
    return withTrace(block, `${playerAwait('setX', x)}\n`);
  };

  javascriptGenerator.forBlock['motion_set_y_to'] = function(block: Blockly.Block) {
    const y = javascriptGenerator.valueToCode(block, 'Y', Order.ATOMIC) || '0';
    return withTrace(block, `${playerAwait('setY', y)}\n`);
  };

  // --------------- 外观类（__player：造型/说思考）---------------
  javascriptGenerator.forBlock['looks_say_for_seconds'] = function(block: Blockly.Block) {
    const text = javascriptGenerator.valueToCode(block, 'TEXT', Order.ATOMIC) || '"Hello"';
    const seconds = javascriptGenerator.valueToCode(block, 'SECONDS', Order.ATOMIC) || '2';
    return withTrace(block, `${playerAwait('sayForSeconds', `${text}, ${seconds}`)}\n`);
  };

  javascriptGenerator.forBlock['looks_say'] = function(block: Blockly.Block) {
    const text = javascriptGenerator.valueToCode(block, 'TEXT', Order.ATOMIC) || '"Hello"';
    return withTrace(block, `${playerSync('say', text)};\n`);
  };

  javascriptGenerator.forBlock['looks_think_for_seconds'] = function(block: Blockly.Block) {
    const text = javascriptGenerator.valueToCode(block, 'TEXT', Order.ATOMIC) || '"Hmm..."';
    const seconds = javascriptGenerator.valueToCode(block, 'SECONDS', Order.ATOMIC) || '2';
    return withTrace(block, `${playerAwait('thinkForSeconds', `${text}, ${seconds}`)}\n`);
  };

  javascriptGenerator.forBlock['looks_think'] = function(block: Blockly.Block) {
    const text = javascriptGenerator.valueToCode(block, 'TEXT', Order.ATOMIC) || '"Hmm..."';
    return withTrace(block, `${playerSync('think', text)};\n`);
  };

  javascriptGenerator.forBlock['looks_show'] = function(block: Blockly.Block) {
    return withTrace(block, `${playerSync('show', '')};\n`);
  };

  javascriptGenerator.forBlock['looks_hide'] = function(block: Blockly.Block) {
    return withTrace(block, `${playerSync('hide', '')};\n`);
  };

  javascriptGenerator.forBlock['looks_switch_costume'] = function(block: Blockly.Block) {
    const costume = block.getFieldValue('COSTUME');
    return withTrace(block, `${playerSync('switchCostume', `'${costume}'`)};\n`);
  };

  javascriptGenerator.forBlock['looks_next_costume'] = function(block: Blockly.Block) {
    return withTrace(block, `${playerSync('nextCostume', '')};\n`);
  };

  javascriptGenerator.forBlock['looks_change_size_by'] = function(block: Blockly.Block) {
    const change = javascriptGenerator.valueToCode(block, 'CHANGE', Order.ATOMIC) || '10';
    return withTrace(block, `${playerSync('changeSizeBy', change)};\n`);
  };

  javascriptGenerator.forBlock['looks_set_size_to'] = function(block: Blockly.Block) {
    const size = javascriptGenerator.valueToCode(block, 'SIZE', Order.ATOMIC) || '100';
    return withTrace(block, `${playerSync('setSize', size)};\n`);
  };

  javascriptGenerator.forBlock['looks_change_color_effect'] = function(block: Blockly.Block) {
    const effect = block.getFieldValue('EFFECT');
    const change = javascriptGenerator.valueToCode(block, 'CHANGE', Order.ATOMIC) || '25';
    return withTrace(block, `${playerSync('changeEffect', `'${effect}', ${change}`)};\n`);
  };

  javascriptGenerator.forBlock['looks_set_color_effect'] = function(block: Blockly.Block) {
    const effect = block.getFieldValue('EFFECT');
    const value = javascriptGenerator.valueToCode(block, 'VALUE', Order.ATOMIC) || '0';
    return withTrace(block, `${playerSync('setEffect', `'${effect}', ${value}`)};\n`);
  };

  javascriptGenerator.forBlock['looks_clear_graphic_effects'] = function(block: Blockly.Block) {
    return withTrace(block, `${playerSync('clearGraphicEffects', '')};\n`);
  };

  javascriptGenerator.forBlock['looks_go_to_front'] = function(block: Blockly.Block) {
    return withTrace(block, `${playerSync('goToFront', '')};\n`);
  };

  javascriptGenerator.forBlock['looks_go_back_layers'] = function(block: Blockly.Block) {
    const layers = javascriptGenerator.valueToCode(block, 'LAYERS', Order.ATOMIC) || '1';
    return withTrace(block, `${playerSync('goBackLayers', layers)};\n`);
  };

  javascriptGenerator.forBlock['looks_set_color'] = function(block: Blockly.Block) {
    const color = block.getFieldValue('COLOR');
    return withTrace(block, `${playerSync('setColor', `'${color}'`)};\n`);
  };

  javascriptGenerator.forBlock['looks_costume_number'] = function(block: Blockly.Block) {
    void block;
    return [playerExpr('costumeNumber'), Order.FUNCTION_CALL];
  };

  // --------------- 控制类（循环/等待 + __engine__ 广播）---------------
  javascriptGenerator.forBlock['control_wait'] = function(block: Blockly.Block) {
    const seconds = javascriptGenerator.valueToCode(block, 'SECONDS', Order.ATOMIC) || '1';
    return withTrace(block, `${playerAwait('wait', seconds)}\n`);
  };

  javascriptGenerator.forBlock['control_repeat'] = function(block: Blockly.Block) {
    const times = javascriptGenerator.valueToCode(block, 'TIMES', Order.ATOMIC) || '10';
    const branch = javascriptGenerator.statementToCode(block, 'DO');
    return withTrace(block, `for (let __i = 0; __i < ${times}; __i++) {
${engineYield()}${branch}}`);
  };

  javascriptGenerator.forBlock['control_forever'] = function(block: Blockly.Block) {
    const branch = javascriptGenerator.statementToCode(block, 'DO');
    return withTrace(block, `while (true) {
${engineYield()}${branch}}`);
  };

  javascriptGenerator.forBlock['control_if'] = function(block: Blockly.Block) {
    const condition = javascriptGenerator.valueToCode(block, 'CONDITION', Order.NONE) || 'false';
    const branch = javascriptGenerator.statementToCode(block, 'DO');
    return withTrace(block, `if (${condition}) {
${branch}}
`);
  };

  javascriptGenerator.forBlock['control_if_else'] = function(block: Blockly.Block) {
    const condition = javascriptGenerator.valueToCode(block, 'CONDITION', Order.NONE) || 'false';
    const branch = javascriptGenerator.statementToCode(block, 'DO');
    const elseBranch = javascriptGenerator.statementToCode(block, 'ELSE');
    return withTrace(block, `if (${condition}) {
${branch}} else {
${elseBranch}}
`);
  };

  javascriptGenerator.forBlock['control_wait_until'] = function(block: Blockly.Block) {
    const condition = javascriptGenerator.valueToCode(block, 'CONDITION', Order.NONE) || 'false';
    return withTrace(block, `while (!(${condition})) {
${engineYield()}  ${playerAwait('wait', '0.1')};
}
`);
  };

  javascriptGenerator.forBlock['control_repeat_until'] = function(block: Blockly.Block) {
    const condition = javascriptGenerator.valueToCode(block, 'CONDITION', Order.NONE) || 'false';
    const branch = javascriptGenerator.statementToCode(block, 'DO');
    return withTrace(block, `while (!(${condition})) {
${engineYield()}${branch}}`);
  };

  javascriptGenerator.forBlock['control_stop'] = function(block: Blockly.Block) {
    const stopOption = block.getFieldValue('STOP_OPTION');
    return withTrace(block, `${playerSync('stop', `'${stopOption}'`)};\n`);
  };

  javascriptGenerator.forBlock['control_start_as_clone'] = function() {
    return '';
  };

  javascriptGenerator.forBlock['control_create_clone'] = function(block: Blockly.Block) {
    const option = block.getFieldValue('CLONE_OPTION');
    return withTrace(block, `${playerSync('createClone', `'${option}'`)};\n`);
  };

  javascriptGenerator.forBlock['control_delete_clone'] = function(block: Blockly.Block) {
    void block;
    return withTrace(block, `${playerSync('deleteClone', '')};\n`);
  };

  javascriptGenerator.forBlock['control_broadcast'] = function(block: Blockly.Block) {
    const message = block.getFieldValue('BROADCAST_OPTION');
    return withTrace(block, engineSync('broadcast', `'${message}'`));
  };

  javascriptGenerator.forBlock['control_broadcast_wait'] = function(block: Blockly.Block) {
    const message = block.getFieldValue('BROADCAST_OPTION');
    return withTrace(block, engineAwait('broadcastWait', `'${message}'`));
  };

  // --------------- 事件类 ---------------
  javascriptGenerator.forBlock['event_whenflagclicked'] = function() {
    return '';
  };
  
  javascriptGenerator.forBlock['event_whenkeypressed'] = function() {
    return '';
  };
  
  javascriptGenerator.forBlock['event_whenthisspriteclicked'] = function() {
    return '';
  };
  
  javascriptGenerator.forBlock['event_whenstageclicked'] = function() {
    return '';
  };
  
  javascriptGenerator.forBlock['event_whengreaterthan'] = function() {
    return '';
  };
  
  javascriptGenerator.forBlock['event_whenbackdropswitchesto'] = function() {
    return '';
  };
  
  javascriptGenerator.forBlock['event_whenbroadcastreceived'] = function() {
    return '';
  };
  
  javascriptGenerator.forBlock['event_whentimer'] = function() {
    return '';
  };
  
  javascriptGenerator.forBlock['event_when_distance'] = function() {
    return '';
  };
  
  javascriptGenerator.forBlock['event_when_collision'] = function() {
    return '';
  };
  
  javascriptGenerator.forBlock['event_when_proximity'] = function() {
    return '';
  };
  
  javascriptGenerator.forBlock['event_when_sceneloaded'] = function() {
    return '';
  };
  
  javascriptGenerator.forBlock['event_when_start'] = function() {
    return '';
  };
  
  javascriptGenerator.forBlock['event_when_stop'] = function() {
    return '';
  };

  // --------------- 运算类 ---------------
  javascriptGenerator.forBlock['operator_add'] = function(block: Blockly.Block) {
    const num1 = javascriptGenerator.valueToCode(block, 'NUM1', Order.ATOMIC) || '0';
    const num2 = javascriptGenerator.valueToCode(block, 'NUM2', Order.ATOMIC) || '0';
    return [`(${num1} + ${num2})`, Order.ADDITION];
  };
  
  javascriptGenerator.forBlock['operator_subtract'] = function(block: Blockly.Block) {
    const num1 = javascriptGenerator.valueToCode(block, 'NUM1', Order.ATOMIC) || '0';
    const num2 = javascriptGenerator.valueToCode(block, 'NUM2', Order.ATOMIC) || '0';
    return [`(${num1} - ${num2})`, Order.SUBTRACTION];
  };
  
  javascriptGenerator.forBlock['operator_multiply'] = function(block: Blockly.Block) {
    const num1 = javascriptGenerator.valueToCode(block, 'NUM1', Order.ATOMIC) || '0';
    const num2 = javascriptGenerator.valueToCode(block, 'NUM2', Order.ATOMIC) || '0';
    return [`(${num1} * ${num2})`, Order.MULTIPLICATION];
  };
  
  javascriptGenerator.forBlock['operator_divide'] = function(block: Blockly.Block) {
    const num1 = javascriptGenerator.valueToCode(block, 'NUM1', Order.ATOMIC) || '0';
    const num2 = javascriptGenerator.valueToCode(block, 'NUM2', Order.ATOMIC) || '1';
    return [`(${num1} / ${num2})`, Order.DIVISION];
  };
  
  javascriptGenerator.forBlock['operator_random'] = function(block: Blockly.Block) {
    const from = javascriptGenerator.valueToCode(block, 'FROM', Order.ATOMIC) || '1';
    const to = javascriptGenerator.valueToCode(block, 'TO', Order.ATOMIC) || '10';
    return [`Math.floor(Math.random() * (${to} - ${from} + 1)) + ${from}`, Order.FUNCTION_CALL];
  };
  
  javascriptGenerator.forBlock['operator_gt'] = function(block: Blockly.Block) {
    const operand1 = javascriptGenerator.valueToCode(block, 'OPERAND1', Order.ATOMIC) || '0';
    const operand2 = javascriptGenerator.valueToCode(block, 'OPERAND2', Order.ATOMIC) || '0';
    return [`(${operand1} > ${operand2})`, Order.RELATIONAL];
  };
  
  javascriptGenerator.forBlock['operator_lt'] = function(block: Blockly.Block) {
    const operand1 = javascriptGenerator.valueToCode(block, 'OPERAND1', Order.ATOMIC) || '0';
    const operand2 = javascriptGenerator.valueToCode(block, 'OPERAND2', Order.ATOMIC) || '0';
    return [`(${operand1} < ${operand2})`, Order.RELATIONAL];
  };
  
  javascriptGenerator.forBlock['operator_equals'] = function(block: Blockly.Block) {
    const operand1 = javascriptGenerator.valueToCode(block, 'OPERAND1', Order.ATOMIC) || '0';
    const operand2 = javascriptGenerator.valueToCode(block, 'OPERAND2', Order.ATOMIC) || '0';
    return [engineExpr('equals', `${operand1}, ${operand2}`), Order.FUNCTION_CALL];
  };
  
  javascriptGenerator.forBlock['operator_and'] = function(block: Blockly.Block) {
    const operand1 = javascriptGenerator.valueToCode(block, 'OPERAND1', Order.LOGICAL_AND) || 'false';
    const operand2 = javascriptGenerator.valueToCode(block, 'OPERAND2', Order.LOGICAL_AND) || 'false';
    return [`(${operand1} && ${operand2})`, Order.LOGICAL_AND];
  };
  
  javascriptGenerator.forBlock['operator_or'] = function(block: Blockly.Block) {
    const operand1 = javascriptGenerator.valueToCode(block, 'OPERAND1', Order.LOGICAL_OR) || 'false';
    const operand2 = javascriptGenerator.valueToCode(block, 'OPERAND2', Order.LOGICAL_OR) || 'false';
    return [`(${operand1} || ${operand2})`, Order.LOGICAL_OR];
  };
  
  javascriptGenerator.forBlock['operator_not'] = function(block: Blockly.Block) {
    const operand = javascriptGenerator.valueToCode(block, 'OPERAND', Order.LOGICAL_NOT) || 'false';
    return [`(!${operand})`, Order.LOGICAL_NOT];
  };

  // --------------- 侦测类 ---------------
  javascriptGenerator.forBlock['sensing_sprite_name'] = function(block: Blockly.Block) {
    const name = block.getFieldValue('SPRITE') || '角色1';
    return [`"${name}"`, Order.ATOMIC];
  };

  javascriptGenerator.forBlock['sensing_last_clicked_sprite_name'] = function() {
    return [`(${engineExpr('getLastClickedSpriteName')} || "")`, Order.ATOMIC];
  };

  javascriptGenerator.forBlock['sensing_last_stage_click_time'] = function() {
    return [`(${engineExpr('getLastStageClickAtMs')} || 0)`, Order.ATOMIC];
  };

  // --------------- Phase3：侦测（子集，__engine__）---------------
  javascriptGenerator.forBlock['sensing_askandwait'] = function(block: Blockly.Block) {
    const q = javascriptGenerator.valueToCode(block, 'QUESTION', Order.ATOMIC) || '"名字？"';
    return withTrace(block, engineAwait('askAndWait', q));
  };
  javascriptGenerator.forBlock['sensing_answer'] = function() {
    return [engineExpr('getAnswer'), Order.ATOMIC];
  };
  javascriptGenerator.forBlock['sensing_keypressed'] = function(block: Blockly.Block) {
    const k = String(block.getFieldValue('KEY') ?? 'space');
    return [engineExpr('isKeyPressed', JSON.stringify(k)), Order.ATOMIC];
  };
  javascriptGenerator.forBlock['sensing_mousedown'] = function() {
    return [engineExpr('isMouseDown'), Order.ATOMIC];
  };
  javascriptGenerator.forBlock['sensing_mousex'] = function() {
    return [engineExpr('getMouseX'), Order.ATOMIC];
  };
  javascriptGenerator.forBlock['sensing_mousey'] = function() {
    return [engineExpr('getMouseY'), Order.ATOMIC];
  };
  javascriptGenerator.forBlock['sensing_timer'] = function() {
    return [engineExpr('getTimerSeconds'), Order.ATOMIC];
  };
  javascriptGenerator.forBlock['sensing_resettimer'] = function(block: Blockly.Block) {
    return withTrace(block, engineSync('resetTimer', ''));
  };
  javascriptGenerator.forBlock['sensing_loudness'] = function() {
    return [loudnessExpr(), Order.ATOMIC];
  };

  javascriptGenerator.forBlock['sensing_touchingobject'] = function(block: Blockly.Block) {
    const t = String(block.getFieldValue('TARGET') ?? '目标1');
    return [engineExpr('isTouchingObject', JSON.stringify(t)), Order.ATOMIC];
  };

  javascriptGenerator.forBlock['sensing_distanceto'] = function(block: Blockly.Block) {
    const t = String(block.getFieldValue('TARGET') ?? '_mouse_');
    return [engineExpr('distanceTo', JSON.stringify(t)), Order.ATOMIC];
  };

  javascriptGenerator.forBlock['sensing_of'] = function(block: Blockly.Block) {
    const obj = String(block.getFieldValue('OBJECT') ?? '角色1');
    const prop = String(block.getFieldValue('PROPERTY') ?? 'x');
    return [engineExpr('getObjectProperty', `${JSON.stringify(obj)}, ${JSON.stringify(prop)}`), Order.ATOMIC];
  };

  javascriptGenerator.forBlock['sensing_current'] = function(block: Blockly.Block) {
    const part = String(block.getFieldValue('PART') ?? 'minute');
    return [engineExpr('getCurrentTimePart', JSON.stringify(part)), Order.ATOMIC];
  };

  javascriptGenerator.forBlock['sensing_dayssince2000'] = function() {
    return [engineExpr('getDaysSince2000'), Order.ATOMIC];
  };

  javascriptGenerator.forBlock['sensing_username'] = function() {
    return [engineExpr('getUsername'), Order.ATOMIC];
  };

  javascriptGenerator.forBlock['sensing_loud'] = function() {
    return [`${loudnessExpr()} > 10`, Order.ATOMIC];
  };

  javascriptGenerator.forBlock['sensing_setdragmode'] = function(block: Blockly.Block) {
    const mode = String(block.getFieldValue('MODE') ?? 'not draggable');
    return withTrace(block, engineSync('setDragMode', JSON.stringify(mode)));
  };

  javascriptGenerator.forBlock['sensing_touchingcolor'] = function(block: Blockly.Block) {
    const c = String(block.getFieldValue('COLOR') ?? '#ff0000');
    return [engineExpr('isTouchingColor', JSON.stringify(c)), Order.ATOMIC];
  };

  javascriptGenerator.forBlock['sensing_coloristouchingcolor'] = function(block: Blockly.Block) {
    const c1 = String(block.getFieldValue('COLOR1') ?? '#ff0000');
    const c2 = String(block.getFieldValue('COLOR2') ?? '#00ff00');
    return [engineExpr('isColorTouchingColor', `${JSON.stringify(c1)}, ${JSON.stringify(c2)}`), Order.ATOMIC];
  };

  javascriptGenerator.forBlock['sensing_videoon'] = function(block: Blockly.Block) {
    const what = String(block.getFieldValue('WHAT') ?? 'motion');
    const where = String(block.getFieldValue('WHERE') ?? 'stage');
    return [engineExpr('videoOn', `${JSON.stringify(what)}, ${JSON.stringify(where)}`), Order.ATOMIC];
  };

  // --------------- Phase3：变量/列表（__engine__）---------------
  javascriptGenerator.forBlock['variables_set'] = function(block: Blockly.Block) {
    const name = String(block.getFieldValue('VAR') ?? 'myVar');
    const v = javascriptGenerator.valueToCode(block, 'VALUE', Order.ATOMIC) || '0';
    return withTrace(block, engineSync('setVariable', `${JSON.stringify(name)}, ${v}`));
  };
  javascriptGenerator.forBlock['variables_change'] = function(block: Blockly.Block) {
    const name = String(block.getFieldValue('VAR') ?? 'myVar');
    const d = javascriptGenerator.valueToCode(block, 'DELTA', Order.ATOMIC) || '1';
    return withTrace(block, engineSync('changeVariable', `${JSON.stringify(name)}, ${d}`));
  };
  javascriptGenerator.forBlock['variables_get'] = function(block: Blockly.Block) {
    const name = String(block.getFieldValue('VAR') ?? 'myVar');
    return [engineExpr('getVariable', JSON.stringify(name)), Order.ATOMIC];
  };
  javascriptGenerator.forBlock['variables_show'] = function(block: Blockly.Block) {
    // TODO: 变量监视器 UI
    return withTrace(block, `/* show var ${String(block.getFieldValue('VAR') ?? '')} */\n`);
  };
  javascriptGenerator.forBlock['variables_hide'] = function(block: Blockly.Block) {
    return withTrace(block, `/* hide var ${String(block.getFieldValue('VAR') ?? '')} */\n`);
  };
  javascriptGenerator.forBlock['lists_create_with'] = function(block: Blockly.Block) {
    const name = String(block.getFieldValue('LIST') ?? 'list');
    return withTrace(block, engineSync('createList', JSON.stringify(name)));
  };
  javascriptGenerator.forBlock['lists_add'] = function(block: Blockly.Block) {
    const name = String(block.getFieldValue('LIST') ?? 'list');
    const item = javascriptGenerator.valueToCode(block, 'ITEM', Order.ATOMIC) || '""';
    return withTrace(block, engineSync('addToList', `${JSON.stringify(name)}, ${item}`));
  };
  javascriptGenerator.forBlock['lists_delete'] = function(block: Blockly.Block) {
    const name = String(block.getFieldValue('LIST') ?? 'list');
    const idx = javascriptGenerator.valueToCode(block, 'INDEX', Order.ATOMIC) || '1';
    return withTrace(block, engineSync('deleteListItem', `${JSON.stringify(name)}, ${idx}`));
  };
  javascriptGenerator.forBlock['lists_insert'] = function(block: Blockly.Block) {
    const name = String(block.getFieldValue('LIST') ?? 'list');
    const idx = javascriptGenerator.valueToCode(block, 'INDEX', Order.ATOMIC) || '1';
    const item = javascriptGenerator.valueToCode(block, 'ITEM', Order.ATOMIC) || '""';
    return withTrace(block, engineSync('insertListItem', `${JSON.stringify(name)}, ${idx}, ${item}`));
  };
  javascriptGenerator.forBlock['lists_replace'] = function(block: Blockly.Block) {
    const name = String(block.getFieldValue('LIST') ?? 'list');
    const idx = javascriptGenerator.valueToCode(block, 'INDEX', Order.ATOMIC) || '1';
    const item = javascriptGenerator.valueToCode(block, 'ITEM', Order.ATOMIC) || '""';
    return withTrace(block, engineSync('replaceListItem', `${JSON.stringify(name)}, ${idx}, ${item}`));
  };
  javascriptGenerator.forBlock['lists_get'] = function(block: Blockly.Block) {
    const name = String(block.getFieldValue('LIST') ?? 'list');
    const idx = javascriptGenerator.valueToCode(block, 'INDEX', Order.ATOMIC) || '1';
    return [engineExpr('getListItem', `${JSON.stringify(name)}, ${idx}`), Order.ATOMIC];
  };
  javascriptGenerator.forBlock['lists_length'] = function(block: Blockly.Block) {
    const name = String(block.getFieldValue('LIST') ?? 'list');
    return [engineExpr('getListLength', JSON.stringify(name)), Order.ATOMIC];
  };
  javascriptGenerator.forBlock['lists_contains'] = function(block: Blockly.Block) {
    const name = String(block.getFieldValue('LIST') ?? 'list');
    const item = javascriptGenerator.valueToCode(block, 'ITEM', Order.ATOMIC) || '""';
    return [engineExpr('listContains', `${JSON.stringify(name)}, ${item}`), Order.ATOMIC];
  };

  // --------------- Phase3：运算/文本/逻辑 ---------------
  javascriptGenerator.forBlock['math_number'] = function(block: Blockly.Block) {
    const n = Number(block.getFieldValue('NUM') ?? 0);
    return [`${Number.isFinite(n) ? n : 0}`, Order.ATOMIC];
  };

  javascriptGenerator.forBlock['math_arithmetic'] = function(block: Blockly.Block) {
    const op = String(block.getFieldValue('OP') ?? 'ADD');
    const a = javascriptGenerator.valueToCode(block, 'A', Order.ATOMIC) || '0';
    const b = javascriptGenerator.valueToCode(block, 'B', Order.ATOMIC) || '0';
    const expr =
      op === 'MINUS' ? `(${a} - ${b})`
        : op === 'MULTIPLY' ? `(${a} * ${b})`
          : op === 'DIVIDE' ? `(${a} / ${b})`
            : `(${a} + ${b})`;
    return [expr, Order.ATOMIC];
  };

  javascriptGenerator.forBlock['math_single'] = function(block: Blockly.Block) {
    const op = String(block.getFieldValue('OP') ?? 'SQRT');
    const n = javascriptGenerator.valueToCode(block, 'NUM', Order.ATOMIC) || '0';
    const expr =
      op === 'ABS' ? `Math.abs(${n})`
        : op === 'LN' ? `Math.log(${n})`
          : op === 'LOG10' ? `Math.log10(${n})`
            : op === 'EXP' ? `Math.exp(${n})`
              : op === 'POW10' ? `Math.pow(10, ${n})`
                : `Math.sqrt(${n})`;
    return [expr, Order.FUNCTION_CALL];
  };

  javascriptGenerator.forBlock['math_trig'] = function(block: Blockly.Block) {
    const op = String(block.getFieldValue('OP') ?? 'SIN');
    const n = javascriptGenerator.valueToCode(block, 'NUM', Order.ATOMIC) || '0';
    const rad = `((${n}) * Math.PI / 180)`;
    const expr =
      op === 'COS' ? `Math.cos(${rad})`
        : op === 'TAN' ? `Math.tan(${rad})`
          : op === 'ASIN' ? `(Math.asin(${n}) * 180 / Math.PI)`
            : op === 'ACOS' ? `(Math.acos(${n}) * 180 / Math.PI)`
              : op === 'ATAN' ? `(Math.atan(${n}) * 180 / Math.PI)`
                : `Math.sin(${rad})`;
    return [expr, Order.FUNCTION_CALL];
  };

  javascriptGenerator.forBlock['math_constant'] = function(block: Blockly.Block) {
    const c = String(block.getFieldValue('CONSTANT') ?? 'PI');
    return [c === 'E' ? 'Math.E' : 'Math.PI', Order.ATOMIC];
  };

  javascriptGenerator.forBlock['math_number_property'] = function(block: Blockly.Block) {
    const prop = String(block.getFieldValue('PROP') ?? 'EVEN');
    const n = javascriptGenerator.valueToCode(block, 'NUM', Order.ATOMIC) || '0';
    const expr =
      prop === 'ODD' ? `(Number(${n}) % 2 !== 0)`
        : prop === 'WHOLE' ? `Number.isInteger(Number(${n}))`
          : prop === 'POSITIVE' ? `(Number(${n}) > 0)`
            : prop === 'NEGATIVE' ? `(Number(${n}) < 0)`
              : `(Number(${n}) % 2 === 0)`;
    return [expr, Order.ATOMIC];
  };

  javascriptGenerator.forBlock['math_round'] = function(block: Blockly.Block) {
    const op = String(block.getFieldValue('OP') ?? 'ROUND');
    const n = javascriptGenerator.valueToCode(block, 'NUM', Order.ATOMIC) || '0';
    const expr = op === 'CEIL' ? `Math.ceil(${n})` : op === 'FLOOR' ? `Math.floor(${n})` : `Math.round(${n})`;
    return [expr, Order.FUNCTION_CALL];
  };

  javascriptGenerator.forBlock['math_mod'] = function(block: Blockly.Block) {
    const a = javascriptGenerator.valueToCode(block, 'DIVIDEND', Order.ATOMIC) || '0';
    const b = javascriptGenerator.valueToCode(block, 'DIVISOR', Order.ATOMIC) || '1';
    return [`(Number(${a}) % Number(${b}))`, Order.ATOMIC];
  };

  javascriptGenerator.forBlock['math_constrain'] = function(block: Blockly.Block) {
    const v = javascriptGenerator.valueToCode(block, 'VALUE', Order.ATOMIC) || '0';
    const lo = javascriptGenerator.valueToCode(block, 'LOW', Order.ATOMIC) || '0';
    const hi = javascriptGenerator.valueToCode(block, 'HIGH', Order.ATOMIC) || '0';
    return [`Math.min(Number(${hi}), Math.max(Number(${lo}), Number(${v})))`, Order.FUNCTION_CALL];
  };

  javascriptGenerator.forBlock['math_random_int'] = function(block: Blockly.Block) {
    const from = javascriptGenerator.valueToCode(block, 'FROM', Order.ATOMIC) || '0';
    const to = javascriptGenerator.valueToCode(block, 'TO', Order.ATOMIC) || '0';
    return [`(Math.floor(Math.random() * (Math.abs(Number(${to}) - Number(${from})) + 1)) + Math.min(Number(${from}), Number(${to})))`, Order.FUNCTION_CALL];
  };

  javascriptGenerator.forBlock['math_random_float'] = function() {
    return [`Math.random()`, Order.FUNCTION_CALL];
  };

  javascriptGenerator.forBlock['math_atan2'] = function(block: Blockly.Block) {
    const y = javascriptGenerator.valueToCode(block, 'Y', Order.ATOMIC) || '0';
    const x = javascriptGenerator.valueToCode(block, 'X', Order.ATOMIC) || '0';
    return [`(Math.atan2(Number(${y}), Number(${x})) * 180 / Math.PI)`, Order.FUNCTION_CALL];
  };

  javascriptGenerator.forBlock['math_log'] = function(block: Blockly.Block) {
    const n = javascriptGenerator.valueToCode(block, 'NUM', Order.ATOMIC) || '1';
    return [`Math.log(${n})`, Order.FUNCTION_CALL];
  };

  javascriptGenerator.forBlock['math_pow'] = function(block: Blockly.Block) {
    const a = javascriptGenerator.valueToCode(block, 'A', Order.ATOMIC) || '0';
    const b = javascriptGenerator.valueToCode(block, 'B', Order.ATOMIC) || '0';
    return [`Math.pow(${a}, ${b})`, Order.FUNCTION_CALL];
  };

  javascriptGenerator.forBlock['math_is_finite'] = function(block: Blockly.Block) {
    const n = javascriptGenerator.valueToCode(block, 'NUM', Order.ATOMIC) || '0';
    return [`Number.isFinite(Number(${n}))`, Order.FUNCTION_CALL];
  };

  javascriptGenerator.forBlock['math_is_nan'] = function(block: Blockly.Block) {
    const n = javascriptGenerator.valueToCode(block, 'NUM', Order.ATOMIC) || '0';
    return [`Number.isNaN(Number(${n}))`, Order.FUNCTION_CALL];
  };

  javascriptGenerator.forBlock['logic_compare'] = function(block: Blockly.Block) {
    const op = String(block.getFieldValue('OP') ?? 'EQ');
    const a = javascriptGenerator.valueToCode(block, 'A', Order.ATOMIC) || '0';
    const b = javascriptGenerator.valueToCode(block, 'B', Order.ATOMIC) || '0';
    const eqCall = engineExpr('equals', `${a}, ${b}`);
    const expr =
      op === 'NEQ' ? `(!${eqCall})`
        : op === 'LT' ? `(${a} < ${b})`
          : op === 'LTE' ? `(${a} <= ${b})`
            : op === 'GT' ? `(${a} > ${b})`
              : op === 'GTE' ? `(${a} >= ${b})`
                : eqCall;
    return [expr, Order.ATOMIC];
  };

  javascriptGenerator.forBlock['logic_operation'] = function(block: Blockly.Block) {
    const op = String(block.getFieldValue('OP') ?? 'AND');
    const a = javascriptGenerator.valueToCode(block, 'A', Order.LOGICAL_AND) || 'false';
    const b = javascriptGenerator.valueToCode(block, 'B', Order.LOGICAL_AND) || 'false';
    return [op === 'OR' ? `(${a} || ${b})` : `(${a} && ${b})`, op === 'OR' ? Order.LOGICAL_OR : Order.LOGICAL_AND];
  };

  javascriptGenerator.forBlock['logic_negate'] = function(block: Blockly.Block) {
    const v = javascriptGenerator.valueToCode(block, 'BOOL', Order.LOGICAL_NOT) || 'false';
    return [`(!${v})`, Order.LOGICAL_NOT];
  };

  javascriptGenerator.forBlock['logic_boolean'] = function(block: Blockly.Block) {
    const v = String(block.getFieldValue('BOOL') ?? 'TRUE');
    return [v === 'FALSE' ? 'false' : 'true', Order.ATOMIC];
  };

  javascriptGenerator.forBlock['logic_null'] = function() {
    return ['null', Order.ATOMIC];
  };

  javascriptGenerator.forBlock['logic_ternary'] = function(block: Blockly.Block) {
    const c = javascriptGenerator.valueToCode(block, 'IF', Order.CONDITIONAL) || 'false';
    const t = javascriptGenerator.valueToCode(block, 'THEN', Order.CONDITIONAL) || 'null';
    const e = javascriptGenerator.valueToCode(block, 'ELSE', Order.CONDITIONAL) || 'null';
    return [`(${c} ? ${t} : ${e})`, Order.CONDITIONAL];
  };

  javascriptGenerator.forBlock['text'] = function(block: Blockly.Block) {
    const t = String(block.getFieldValue('TEXT') ?? '');
    return [JSON.stringify(t), Order.ATOMIC];
  };

  javascriptGenerator.forBlock['text_join'] = function(block: Blockly.Block) {
    const a = javascriptGenerator.valueToCode(block, 'A', Order.ATOMIC) || '\"\"';
    const b = javascriptGenerator.valueToCode(block, 'B', Order.ATOMIC) || '\"\"';
    return [`(String(${a}) + String(${b}))`, Order.ATOMIC];
  };

  javascriptGenerator.forBlock['text_length'] = function(block: Blockly.Block) {
    const v = javascriptGenerator.valueToCode(block, 'VALUE', Order.ATOMIC) || '\"\"';
    return [`(String(${v}).length)`, Order.ATOMIC];
  };

  // --------------- Phase3：3D扩展（__engine__：物理/相机/粒子/音效）---------------
  javascriptGenerator.forBlock['3d_set_gravity'] = function(block: Blockly.Block) {
    const g = javascriptGenerator.valueToCode(block, 'G', Order.ATOMIC) || '9.82';
    return withTrace(block, engineSync('setGravity', g));
  };
  javascriptGenerator.forBlock['3d_enable_physics'] = function(block: Blockly.Block) {
    const v = String(block.getFieldValue('ENABLED') ?? 'true');
    return withTrace(block, engineSync('enablePhysics', v));
  };
  javascriptGenerator.forBlock['3d_set_bounciness'] = function(block: Blockly.Block) {
    const v = javascriptGenerator.valueToCode(block, 'V', Order.ATOMIC) || '0';
    return withTrace(block, engineSync('setBounciness', v));
  };
  javascriptGenerator.forBlock['3d_set_friction'] = function(block: Blockly.Block) {
    const v = javascriptGenerator.valueToCode(block, 'V', Order.ATOMIC) || '0.3';
    return withTrace(block, engineSync('setFriction', v));
  };
  javascriptGenerator.forBlock['3d_apply_force'] = function(block: Blockly.Block) {
    const x = javascriptGenerator.valueToCode(block, 'X', Order.ATOMIC) || '0';
    const y = javascriptGenerator.valueToCode(block, 'Y', Order.ATOMIC) || '0';
    const z = javascriptGenerator.valueToCode(block, 'Z', Order.ATOMIC) || '0';
    return withTrace(block, engineSync('applyForce', `${x}, ${y}, ${z}`));
  };
  javascriptGenerator.forBlock['3d_set_mass'] = function(block: Blockly.Block) {
    const m = javascriptGenerator.valueToCode(block, 'M', Order.ATOMIC) || '1';
    return withTrace(block, engineSync('setMass', m));
  };
  javascriptGenerator.forBlock['3d_set_rigidbody'] = function(block: Blockly.Block) {
    const v = String(block.getFieldValue('ENABLED') ?? 'true');
    return withTrace(block, engineSync('setRigidbody', v));
  };
  javascriptGenerator.forBlock['3d_set_trigger'] = function(block: Blockly.Block) {
    const v = String(block.getFieldValue('ENABLED') ?? 'false');
    return withTrace(block, engineSync('setTrigger', v));
  };
  javascriptGenerator.forBlock['3d_raycast'] = function(block: Blockly.Block) {
    const sx = javascriptGenerator.valueToCode(block, 'SX', Order.ATOMIC) || '0';
    const sy = javascriptGenerator.valueToCode(block, 'SY', Order.ATOMIC) || '0';
    const sz = javascriptGenerator.valueToCode(block, 'SZ', Order.ATOMIC) || '0';
    const ex = javascriptGenerator.valueToCode(block, 'EX', Order.ATOMIC) || '0';
    const ey = javascriptGenerator.valueToCode(block, 'EY', Order.ATOMIC) || '0';
    const ez = javascriptGenerator.valueToCode(block, 'EZ', Order.ATOMIC) || '0';
    return [
      engineExpr('raycast', `{ x: ${sx}, y: ${sy}, z: ${sz} }, { x: ${ex}, y: ${ey}, z: ${ez} }`),
      Order.ATOMIC,
    ];
  };

  javascriptGenerator.forBlock['3d_camera_follow'] = (block: Blockly.Block) => {
    const target = String(block.getFieldValue('TARGET') ?? '');
    return withTrace(block, engineSync('cameraFollow', JSON.stringify(target)));
  };
  javascriptGenerator.forBlock['3d_switch_view'] = (block: Blockly.Block) => {
    const view = String(block.getFieldValue('VIEW') ?? 'tp');
    const mode = view === 'fp' ? 'fp' : view === 'tp' ? 'tp' : 'orbit';
    return withTrace(block, engineSync('switchView', JSON.stringify(mode)));
  };
  javascriptGenerator.forBlock['3d_create_particles'] = (block: Blockly.Block) => {
    const type = String(block.getFieldValue('TYPE') ?? 'spark');
    const count = javascriptGenerator.valueToCode(block, 'COUNT', Order.ATOMIC) || '20';
    const t = type === 'smoke' ? 'smoke' : 'spark';
    return withTrace(block, engineSync('createParticles', `${JSON.stringify(t)}, ${count}`));
  };
  javascriptGenerator.forBlock['3d_play_animation'] = (block: Blockly.Block) =>
    withTrace(block, `/* play anim ${String(block.getFieldValue('ANIM') ?? '')} */\n`);
  javascriptGenerator.forBlock['3d_stop_animation'] = (block: Blockly.Block) =>
    withTrace(block, `/* stop anim */\n`);
  javascriptGenerator.forBlock['3d_set_material'] = (block: Blockly.Block) =>
    withTrace(block, `/* set material ${String(block.getFieldValue('MAT') ?? '')} */\n`);
  javascriptGenerator.forBlock['3d_add_light'] = (block: Blockly.Block) =>
    withTrace(block, `/* add light ${String(block.getFieldValue('LIGHT') ?? '')} */\n`);
  javascriptGenerator.forBlock['3d_set_shadow'] = (block: Blockly.Block) =>
    withTrace(block, `/* shadow ${String(block.getFieldValue('ENABLED') ?? '')} */\n`);
  javascriptGenerator.forBlock['3d_play_3d_sound'] = (block: Blockly.Block) => {
    const sound = String(block.getFieldValue('SOUND') ?? 'beep');
    const x = javascriptGenerator.valueToCode(block, 'X', Order.ATOMIC) || '0';
    const y = javascriptGenerator.valueToCode(block, 'Y', Order.ATOMIC) || '0';
    const z = javascriptGenerator.valueToCode(block, 'Z', Order.ATOMIC) || '0';
    return withTrace(block, engineSync('play3DSound', `${JSON.stringify(sound)}, { x: ${x}, y: ${y}, z: ${z} }`));
  };
}

// 导出代码生成器
export { javascriptGenerator };
