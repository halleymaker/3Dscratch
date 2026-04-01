import { useEffect, useRef, useCallback } from 'react';
import * as Blockly from 'blockly';
import { registerBlocks, initCodeGenerators } from './blockDefinitions';
import { useStore } from '@/store/useStore';

/** 消除控制台「表单字段无 id/name」：Blockly 动态插入的 input 补全属性 */
function ensureBlocklyFormFieldsNamed(container: HTMLElement, idPrefix: string) {
  const fields = container.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    'input, textarea, select'
  );
  let n = 0;
  fields.forEach((el) => {
    if (el.name && el.id) return;
    n += 1;
    const suffix = `${idPrefix}-${n}`;
    if (!el.id) el.id = `blockly-field-${suffix}`;
    if (!el.name) el.name = `blockly-field-${suffix}`;
  });
}

// 积木工具箱配置 - 包含58个核心积木
const toolbox = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: '事件',
      colour: '#CC5C22',
      contents: [
        { kind: 'block', type: 'event_whenflagclicked' },
        { kind: 'block', type: 'event_whenkeypressed' },
        { kind: 'block', type: 'event_whenthisspriteclicked' },
        { kind: 'block', type: 'event_whenstageclicked' },
        { kind: 'block', type: 'event_whengreaterthan' },
        { kind: 'block', type: 'event_whenbackdropswitchesto' },
        { kind: 'block', type: 'event_whenbroadcastreceived' },
        { kind: 'block', type: 'event_whentimer' },
        { kind: 'block', type: 'event_when_distance' },
        { kind: 'block', type: 'event_when_collision' },
        { kind: 'block', type: 'event_when_proximity' },
        { kind: 'block', type: 'event_when_sceneloaded' },
        { kind: 'block', type: 'event_when_start' },
        { kind: 'block', type: 'event_when_stop' },
      ],
    },
    {
      kind: 'category',
      name: '运动',
      colour: '#4C97FF',
      contents: [
        { 
          kind: 'block', 
          type: 'motion_move_forward',
          inputs: {
            STEPS: { shadow: { type: 'math_number', fields: { NUM: 10 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'motion_move_backward',
          inputs: {
            STEPS: { shadow: { type: 'math_number', fields: { NUM: 10 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'motion_turn_left',
          inputs: {
            DEGREES: { shadow: { type: 'math_number', fields: { NUM: 15 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'motion_turn_right',
          inputs: {
            DEGREES: { shadow: { type: 'math_number', fields: { NUM: 15 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'motion_move_in_3d',
          inputs: {
            X: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            Y: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            Z: { shadow: { type: 'math_number', fields: { NUM: 0 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'motion_jump',
          inputs: {
            HEIGHT: { shadow: { type: 'math_number', fields: { NUM: 2 } } }
          }
        },
        { kind: 'block', type: 'motion_go_to_random' },
        { 
          kind: 'block', 
          type: 'motion_go_to_x_y',
          inputs: {
            X: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            Y: { shadow: { type: 'math_number', fields: { NUM: 0 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'motion_glide_to',
          inputs: {
            SECONDS: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
            X: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            Y: { shadow: { type: 'math_number', fields: { NUM: 0 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'motion_point_in_direction',
          inputs: {
            DIRECTION: { shadow: { type: 'math_number', fields: { NUM: 90 } } }
          }
        },
        { kind: 'block', type: 'motion_point_towards' },
        { 
          kind: 'block', 
          type: 'motion_change_x_by',
          inputs: {
            DX: { shadow: { type: 'math_number', fields: { NUM: 10 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'motion_change_y_by',
          inputs: {
            DY: { shadow: { type: 'math_number', fields: { NUM: 10 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'motion_set_x_to',
          inputs: {
            X: { shadow: { type: 'math_number', fields: { NUM: 0 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'motion_set_y_to',
          inputs: {
            Y: { shadow: { type: 'math_number', fields: { NUM: 0 } } }
          }
        },
      ],
    },
    {
      kind: 'category',
      name: '外观',
      colour: '#CF63CF',
      contents: [
        { 
          kind: 'block', 
          type: 'looks_say_for_seconds',
          inputs: {
            TEXT: { shadow: { type: 'text', fields: { TEXT: 'Hello!' } } },
            SECONDS: { shadow: { type: 'math_number', fields: { NUM: 2 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'looks_say',
          inputs: {
            TEXT: { shadow: { type: 'text', fields: { TEXT: 'Hello!' } } }
          }
        },
        { 
          kind: 'block', 
          type: 'looks_think_for_seconds',
          inputs: {
            TEXT: { shadow: { type: 'text', fields: { TEXT: 'Hmm...' } } },
            SECONDS: { shadow: { type: 'math_number', fields: { NUM: 2 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'looks_think',
          inputs: {
            TEXT: { shadow: { type: 'text', fields: { TEXT: 'Hmm...' } } }
          }
        },
        { kind: 'block', type: 'looks_show' },
        { kind: 'block', type: 'looks_hide' },
        { kind: 'block', type: 'looks_switch_costume' },
        { kind: 'block', type: 'looks_next_costume' },
        { 
          kind: 'block', 
          type: 'looks_change_size_by',
          inputs: {
            CHANGE: { shadow: { type: 'math_number', fields: { NUM: 10 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'looks_set_size_to',
          inputs: {
            SIZE: { shadow: { type: 'math_number', fields: { NUM: 100 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'looks_change_color_effect',
          inputs: {
            CHANGE: { shadow: { type: 'math_number', fields: { NUM: 25 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'looks_set_color_effect',
          inputs: {
            VALUE: { shadow: { type: 'math_number', fields: { NUM: 0 } } }
          }
        },
        { kind: 'block', type: 'looks_clear_graphic_effects' },
        { kind: 'block', type: 'looks_go_to_front' },
        { 
          kind: 'block', 
          type: 'looks_go_back_layers',
          inputs: {
            LAYERS: { shadow: { type: 'math_number', fields: { NUM: 1 } } }
          }
        },
        { kind: 'block', type: 'looks_set_color' },
        { kind: 'block', type: 'looks_costume_number' },
      ],
    },
    {
      kind: 'category',
      name: '控制',
      colour: '#FFAB19',
      contents: [
        { 
          kind: 'block', 
          type: 'control_wait',
          inputs: {
            SECONDS: { shadow: { type: 'math_number', fields: { NUM: 1 } } }
          }
        },
        { 
          kind: 'block', 
          type: 'control_repeat',
          inputs: {
            TIMES: { shadow: { type: 'math_number', fields: { NUM: 10 } } }
          }
        },
        { kind: 'block', type: 'control_forever' },
        { kind: 'block', type: 'control_if' },
        { kind: 'block', type: 'control_if_else' },
        { kind: 'block', type: 'control_wait_until' },
        { kind: 'block', type: 'control_repeat_until' },
        { kind: 'block', type: 'control_stop' },
        { kind: 'block', type: 'control_start_as_clone' },
        { kind: 'block', type: 'control_create_clone' },
        { kind: 'block', type: 'control_delete_clone' },
        { kind: 'block', type: 'control_broadcast' },
        { kind: 'block', type: 'control_broadcast_wait' },
      ],
    },
    {
      kind: 'category',
      name: '运算',
      colour: '#59C059',
      contents: [
        { kind: 'block', type: 'math_number' },
        { kind: 'block', type: 'math_arithmetic' },
        { kind: 'block', type: 'math_single' },
        { kind: 'block', type: 'math_trig' },
        { kind: 'block', type: 'math_constant' },
        { kind: 'block', type: 'math_number_property' },
        { kind: 'block', type: 'math_round' },
        { kind: 'block', type: 'math_mod' },
        { kind: 'block', type: 'math_constrain' },
        { kind: 'block', type: 'math_random_int' },
        { kind: 'block', type: 'math_random_float' },
        { kind: 'block', type: 'math_atan2' },
        { kind: 'block', type: 'math_log' },
        { kind: 'block', type: 'math_pow' },
        { kind: 'block', type: 'math_is_finite' },
        { kind: 'block', type: 'math_is_nan' },
        { kind: 'block', type: 'logic_compare' },
        { kind: 'block', type: 'logic_operation' },
        { kind: 'block', type: 'logic_negate' },
        { kind: 'block', type: 'logic_boolean' },
        { kind: 'block', type: 'logic_null' },
        { kind: 'block', type: 'logic_ternary' },
        { kind: 'block', type: 'text' },
        { kind: 'block', type: 'text_join' },
        { kind: 'block', type: 'text_length' },
        { kind: 'block', type: 'operator_add' },
        { kind: 'block', type: 'operator_subtract' },
        { kind: 'block', type: 'operator_multiply' },
        { kind: 'block', type: 'operator_divide' },
        { kind: 'block', type: 'operator_random' },
        { kind: 'block', type: 'operator_gt' },
        { kind: 'block', type: 'operator_lt' },
        { kind: 'block', type: 'operator_equals' },
        { kind: 'block', type: 'operator_and' },
        { kind: 'block', type: 'operator_or' },
        { kind: 'block', type: 'operator_not' },
      ],
    },
    {
      kind: 'category',
      name: '变量',
      colour: '#FF8C1A',
      contents: [
        {
          kind: 'block',
          type: 'variables_set',
          inputs: {
            VALUE: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        {
          kind: 'block',
          type: 'variables_change',
          inputs: {
            DELTA: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
          },
        },
        { kind: 'block', type: 'variables_get' },
        { kind: 'block', type: 'lists_create_with' },
        { kind: 'block', type: 'lists_add' },
        {
          kind: 'block',
          type: 'lists_delete',
          inputs: {
            INDEX: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
          },
        },
        {
          kind: 'block',
          type: 'lists_insert',
          inputs: {
            INDEX: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
          },
        },
        {
          kind: 'block',
          type: 'lists_replace',
          inputs: {
            INDEX: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
          },
        },
        {
          kind: 'block',
          type: 'lists_get',
          inputs: {
            INDEX: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
          },
        },
        { kind: 'block', type: 'lists_length' },
        { kind: 'block', type: 'lists_contains' },
      ],
    },
    {
      kind: 'category',
      name: '侦测',
      colour: '#5CB1D6',
      contents: [
        { kind: 'block', type: 'sensing_sprite_name' },
        { kind: 'block', type: 'sensing_last_clicked_sprite_name' },
        { kind: 'block', type: 'sensing_last_stage_click_time' },
        { kind: 'block', type: 'sensing_keypressed' },
        { kind: 'block', type: 'sensing_mousedown' },
        { kind: 'block', type: 'sensing_mousex' },
        { kind: 'block', type: 'sensing_mousey' },
        { kind: 'block', type: 'sensing_timer' },
        { kind: 'block', type: 'sensing_resettimer' },
        { kind: 'block', type: 'sensing_askandwait' },
        { kind: 'block', type: 'sensing_answer' },
        { kind: 'block', type: 'sensing_touchingobject' },
        { kind: 'block', type: 'sensing_touchingcolor' },
        { kind: 'block', type: 'sensing_coloristouchingcolor' },
        { kind: 'block', type: 'sensing_distanceto' },
        { kind: 'block', type: 'sensing_of' },
        { kind: 'block', type: 'sensing_current' },
        { kind: 'block', type: 'sensing_dayssince2000' },
        { kind: 'block', type: 'sensing_username' },
        { kind: 'block', type: 'sensing_loud' },
        { kind: 'block', type: 'sensing_setdragmode' },
        { kind: 'block', type: 'sensing_videoon' },
      ],
    },
    {
      kind: 'category',
      name: '3D扩展',
      colour: '#00B3B3',
      contents: [
        { kind: 'block', type: '3d_enable_physics' },
        { kind: 'block', type: '3d_set_gravity', inputs: { G: { shadow: { type: 'math_number', fields: { NUM: 9.82 } } } } },
        { kind: 'block', type: '3d_set_mass', inputs: { M: { shadow: { type: 'math_number', fields: { NUM: 1 } } } } },
        { kind: 'block', type: '3d_set_friction', inputs: { V: { shadow: { type: 'math_number', fields: { NUM: 0.3 } } } } },
        { kind: 'block', type: '3d_set_bounciness', inputs: { V: { shadow: { type: 'math_number', fields: { NUM: 0 } } } } },
        { kind: 'block', type: '3d_set_rigidbody' },
        { kind: 'block', type: '3d_set_trigger' },
        { kind: 'block', type: '3d_apply_force' },
        { kind: 'block', type: '3d_raycast' },
        { kind: 'block', type: '3d_camera_follow' },
        { kind: 'block', type: '3d_switch_view' },
        { kind: 'block', type: '3d_create_particles' },
        { kind: 'block', type: '3d_play_animation' },
        { kind: 'block', type: '3d_stop_animation' },
        { kind: 'block', type: '3d_set_material' },
        { kind: 'block', type: '3d_add_light' },
        { kind: 'block', type: '3d_set_shadow' },
        { kind: 'block', type: '3d_play_3d_sound' },
      ],
    },
  ],
};

// Blockly主题配置
const customTheme = Blockly.Theme.defineTheme('customTheme', {
  name: 'customTheme',
  base: Blockly.Themes.Classic,
  blockStyles: {
    motion_blocks: {
      colourPrimary: '#4C97FF',
      colourSecondary: '#4280D7',
      colourTertiary: '#3373CC',
    },
    looks_blocks: {
      colourPrimary: '#CF63CF',
      colourSecondary: '#C15FC1',
      colourTertiary: '#B259B2',
    },
    control_blocks: {
      colourPrimary: '#FFAB19',
      colourSecondary: '#EC9C13',
      colourTertiary: '#CF8B17',
    },
    event_blocks: {
      colourPrimary: '#CC5C22',
      colourSecondary: '#B84D1A',
      colourTertiary: '#A04115',
    },
    sensing_blocks: {
      colourPrimary: '#5CB1D6',
      colourSecondary: '#47A8D1',
      colourTertiary: '#359CC9',
    },
    operators_blocks: {
      colourPrimary: '#59C059',
      colourSecondary: '#46B946',
      colourTertiary: '#389E38',
    },
  },
  categoryStyles: {
    motion_category: {
      colour: '#4C97FF',
    },
    looks_category: {
      colour: '#CF63CF',
    },
    control_category: {
      colour: '#FFAB19',
    },
    event_category: {
      colour: '#CC5C22',
    },
    sensing_category: {
      colour: '#5CB1D6',
    },
    operators_category: {
      colour: '#59C059',
    },
  },
  componentStyles: {
    workspaceBackgroundColour: '#0F172A',
    toolboxBackgroundColour: '#1E293B',
    toolboxForegroundColour: '#F8FAFC',
    flyoutBackgroundColour: '#1E293B',
    flyoutForegroundColour: '#F8FAFC',
    flyoutOpacity: 0.95,
    scrollbarColour: '#3B82F6',
    insertionMarkerColour: '#22C55E',
    insertionMarkerOpacity: 0.5,
  },
});

export function BlocklyWorkspace() {
  const blocklyDiv = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const blocklyFieldSeq = useRef(0);
  const setBlocksXml = useStore((state) => state.setBlocksXml);
  const currentBlockId = useStore((state) => state.currentBlockId);
  
  // 初始化Blockly
  useEffect(() => {
    if (!blocklyDiv.current) return;
    
    // 注册积木和代码生成器
    registerBlocks();
    initCodeGenerators();
    
    // 创建Blockly工作区
    const workspace = Blockly.inject(blocklyDiv.current, {
      toolbox: toolbox,
      theme: customTheme,
      grid: {
        spacing: 20,
        length: 3,
        colour: '#334155',
        snap: true,
      },
      zoom: {
        controls: true,
        wheel: true,
        startScale: 0.9,
        maxScale: 2,
        minScale: 0.5,
        scaleSpeed: 1.2,
      },
      trashcan: true,
      scrollbars: true,
      sounds: false,
    });
    
    workspaceRef.current = workspace;

    const runEnsureFields = () => {
      if (!blocklyDiv.current) return;
      blocklyFieldSeq.current += 1;
      ensureBlocklyFormFieldsNamed(blocklyDiv.current, String(blocklyFieldSeq.current));
    };
    runEnsureFields();
    const mo = new MutationObserver(() => {
      runEnsureFields();
    });
    mo.observe(blocklyDiv.current, { childList: true, subtree: true });
    
    // 监听积木变化
    const changeListener = () => {
      const xml = Blockly.Xml.workspaceToDom(workspace);
      const xmlText = Blockly.Xml.domToText(xml);
      setBlocksXml(xmlText);
      requestAnimationFrame(runEnsureFields);
    };
    
    workspace.addChangeListener(changeListener);
    
    // 清理函数
    return () => {
      mo.disconnect();
      workspace.removeChangeListener(changeListener);
      workspace.dispose();
      workspaceRef.current = null;
    };
  }, [setBlocksXml]);
  
  // 获取工作区实例
  const getWorkspace = useCallback(() => {
    return workspaceRef.current;
  }, []);
  
  // 暴露到全局
  useEffect(() => {
    (window as unknown as { getBlocklyWorkspace?: () => Blockly.WorkspaceSvg | null }).getBlocklyWorkspace =
      getWorkspace;
    return () => {
      delete (window as unknown as { getBlocklyWorkspace?: () => Blockly.WorkspaceSvg | null }).getBlocklyWorkspace;
    };
  }, [getWorkspace]);

  // 执行高亮：当前执行积木高亮
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws) return;
    if (!currentBlockId) return;
    try {
      ws.highlightBlock(currentBlockId);
    } catch {
      // ignore: 可能是已删除/不存在的 blockId
    }
  }, [currentBlockId]);
  
  return (
    <div className="w-full h-full flex flex-col">
      {/* Blockly工作区 */}
      <div
        ref={blocklyDiv}
        className="flex-1"
        style={{
          minHeight: 0,
        }}
      />
    </div>
  );
}
