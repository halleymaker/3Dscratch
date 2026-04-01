import type { ExampleProject } from "./types";

const XML_NS = 'xmlns="https://developers.google.com/blockly/xml"';

/** 正方形行走：重复 4 次前进与右转 */
const squareWalkXml = `<xml ${XML_NS}>
  <block type="event_whenflagclicked" x="40" y="40">
    <next>
      <block type="control_repeat">
        <value name="TIMES">
          <block type="math_number">
            <field name="NUM">4</field>
          </block>
        </value>
        <statement name="DO">
          <block type="motion_move_forward">
            <value name="STEPS">
              <block type="math_number">
                <field name="NUM">30</field>
              </block>
            </value>
            <next>
              <block type="motion_turn_right">
                <value name="DEGREES">
                  <block type="math_number">
                    <field name="NUM">90</field>
                  </block>
                </value>
              </block>
            </next>
          </block>
        </statement>
      </block>
    </next>
  </block>
</xml>`;

/** 交互：点击角色时说话 */
const interactiveSpriteXml = `<xml ${XML_NS}>
  <block type="event_whenthisspriteclicked" x="40" y="40">
    <next>
      <block type="looks_say">
        <value name="TEXT">
          <block type="text">
            <field name="TEXT">你好，3D！</field>
          </block>
        </value>
      </block>
    </next>
  </block>
</xml>`;

/** 小游戏：绿旗广播 + 接收后前进 */
const simpleGameXml = `<xml ${XML_NS}>
  <block type="event_whenflagclicked" x="40" y="40">
    <next>
      <block type="control_broadcast">
        <field name="BROADCAST_OPTION">message1</field>
      </block>
    </next>
  </block>
  <block type="event_whenbroadcastreceived" x="40" y="220">
    <field name="BROADCAST_OPTION">message1</field>
    <next>
      <block type="motion_move_forward">
        <value name="STEPS">
          <block type="math_number">
            <field name="NUM">40</field>
          </block>
        </value>
      </block>
    </next>
  </block>
</xml>`;

/** 动画：无限循环切换造型并等待 */
const animationDemoXml = `<xml ${XML_NS}>
  <block type="event_whenflagclicked" x="40" y="40">
    <next>
      <block type="control_forever">
        <statement name="DO">
          <block type="looks_next_costume">
            <next>
              <block type="control_wait">
                <value name="SECONDS">
                  <block type="math_number">
                    <field name="NUM">0.5</field>
                  </block>
                </value>
              </block>
            </next>
          </block>
        </statement>
      </block>
    </next>
  </block>
</xml>`;

/** 事件：空格键说话 + 点击舞台跳跃 */
const eventDemoXml = `<xml ${XML_NS}>
  <block type="event_whenkeypressed" x="40" y="40">
    <field name="KEY_OPTION">space</field>
    <next>
      <block type="looks_say">
        <value name="TEXT">
          <block type="text">
            <field name="TEXT">空格</field>
          </block>
        </value>
      </block>
    </next>
  </block>
  <block type="event_whenstageclicked" x="40" y="200">
    <next>
      <block type="motion_jump">
        <value name="HEIGHT">
          <block type="math_number">
            <field name="NUM">1.5</field>
          </block>
        </value>
      </block>
    </next>
  </block>
</xml>`;

/** 里程碑4：粒子 + 3D 音效（最小可用） */
const particlesAndSoundXml = `<xml ${XML_NS}>
  <block type="event_whenflagclicked" x="40" y="40">
    <next>
      <block type="control_forever">
        <statement name="DO">
          <block type="3d_create_particles">
            <field name="TYPE">spark</field>
            <value name="COUNT">
              <block type="math_number">
                <field name="NUM">60</field>
              </block>
            </value>
            <next>
              <block type="3d_play_3d_sound">
                <field name="SOUND">beep</field>
                <value name="X">
                  <block type="math_number">
                    <field name="NUM">0</field>
                  </block>
                </value>
                <value name="Y">
                  <block type="math_number">
                    <field name="NUM">1.2</field>
                  </block>
                </value>
                <value name="Z">
                  <block type="math_number">
                    <field name="NUM">0</field>
                  </block>
                </value>
                <next>
                  <block type="control_wait">
                    <value name="SECONDS">
                      <block type="math_number">
                        <field name="NUM">0.35</field>
                      </block>
                    </value>
                  </block>
                </next>
              </block>
            </next>
          </block>
        </statement>
      </block>
    </next>
  </block>
</xml>`;

export const EXAMPLE_PROJECTS: ExampleProject[] = [
  {
    id: "squareWalk",
    title: "正方形行走",
    description: "绿旗：重复 4 次前进与右转，走出正方形。",
    xml: squareWalkXml,
    taskId: "t1-onboarding",
  },
  {
    id: "interactiveSprite",
    title: "交互精灵",
    description: "点击角色时显示一句话。",
    xml: interactiveSpriteXml,
    taskId: "t1-onboarding",
  },
  {
    id: "simpleGame",
    title: "简单广播",
    description: "绿旗广播消息，接收后让角色前进。",
    xml: simpleGameXml,
  },
  {
    id: "animationDemo",
    title: "造型动画",
    description: "无限循环切换造型并短暂等待。",
    xml: animationDemoXml,
  },
  {
    id: "eventDemo",
    title: "键盘与舞台",
    description: "空格说话，点击舞台跳跃。",
    xml: eventDemoXml,
  },
  {
    id: "particlesAndSound",
    title: "粒子 + 3D音效",
    description: "绿旗：循环创建粒子并在指定位置播放 3D 音效（停止后应无残留）。",
    xml: particlesAndSoundXml,
  },
];

export const EXAMPLE_IDS = EXAMPLE_PROJECTS.map((p) => p.id) as readonly string[];

export function getExampleById(id: string): ExampleProject | undefined {
  return EXAMPLE_PROJECTS.find((p) => p.id === id);
}
