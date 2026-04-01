import { mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(process.cwd(), "deliverables");

async function ensureDir(dir) {
  await mkdir(dir, { recursive: true });
}

async function ensureFile(filePath, contents) {
  try {
    await access(filePath);
    return;
  } catch {
    // create
  }
  await ensureDir(path.dirname(filePath));
  await writeFile(filePath, contents, "utf8");
}

function stubBlockFile({ id, title, category }) {
  return `/**
 * Phase3 交付物：${category}/${title}
 * blockId: ${id}
 *
 * 说明：
 * - 该文件是“交付物目录结构”要求的一部分。
 * - 真实积木注册与代码生成目前仍在主工程的 Blockly/TS 体系内逐步实现。
 */

export const blockId = ${JSON.stringify(id)};

export function defineBlock(/* Blockly */) {
  // TODO: Phase3 完整实现时在此注册 Blockly.Blocks[blockId]
}

export function generateCode(/* block */) {
  // TODO: Phase3 完整实现时在此生成可执行代码
  return "";
}
`;
}

const sensing = [
  ["touchingObject", "sensing_touchingobject", "碰到角色"],
  ["touchingColor", "sensing_touchingcolor", "碰到颜色"],
  ["colorIsTouchingColor", "sensing_coloristouchingcolor", "颜色碰颜色"],
  ["distanceTo", "sensing_distanceto", "到目标距离"],
  ["askAndWait", "sensing_askandwait", "询问并等待"],
  ["answer", "sensing_answer", "回答"],
  ["keyPressed", "sensing_keypressed", "按下某键"],
  ["mouseDown", "sensing_mousedown", "鼠标按下"],
  ["mouseX", "sensing_mousex", "鼠标x"],
  ["mouseY", "sensing_mousey", "鼠标y"],
  ["loudness", "sensing_loudness", "响度"],
  ["timer", "sensing_timer", "计时器"],
  ["resetTimer", "sensing_resettimer", "计时器归零"],
  ["of", "sensing_of", "对象属性"],
  ["current", "sensing_current", "当前时间"],
  ["daysSince2000", "sensing_dayssince2000", "2000至今天数"],
  ["username", "sensing_username", "用户名"],
  ["loud", "sensing_loud", "响度?"],
  ["setDragMode", "sensing_setdragmode", "拖拽模式"],
  ["videoOn", "sensing_videoon", "视频侦测"],
];

const operators = [
  ["number", "math_number", "数字"],
  ["arithmetic", "math_arithmetic", "四则运算"],
  ["single", "math_single", "单参数数学函数"],
  ["trig", "math_trig", "三角函数"],
  ["constant", "math_constant", "数学常量"],
  ["numberProperty", "math_number_property", "数字属性"],
  ["round", "math_round", "舍入"],
  ["mod", "math_mod", "取模"],
  ["constrain", "math_constrain", "范围限制"],
  ["randomInt", "math_random_int", "随机整数"],
  ["randomFloat", "math_random_float", "随机小数"],
  ["atan2", "math_atan2", "atan2"],
  ["log", "math_log", "对数"],
  ["pow", "math_pow", "幂"],
  ["isFinite", "math_is_finite", "有限?"],
  ["isNaN", "math_is_nan", "NaN?"],
  ["compare", "logic_compare", "比较"],
  ["operation", "logic_operation", "逻辑运算"],
  ["negate", "logic_negate", "逻辑非"],
  ["boolean", "logic_boolean", "布尔值"],
  ["null", "logic_null", "null"],
  ["ternary", "logic_ternary", "三元"],
  ["text", "text", "文本"],
  ["textJoin", "text_join", "文本连接"],
  ["textLength", "text_length", "文本长度"],
];

const variables = [
  ["set", "variables_set", "变量赋值"],
  ["change", "variables_change", "变量增减"],
  ["get", "variables_get", "变量读取"],
  ["show", "variables_show", "显示变量"],
  ["hide", "variables_hide", "隐藏变量"],
  ["listCreate", "lists_create_with", "建立列表"],
  ["listAdd", "lists_add", "列表添加"],
  ["listDelete", "lists_delete", "列表删除"],
  ["listInsert", "lists_insert", "列表插入"],
  ["listReplace", "lists_replace", "列表替换"],
  ["listGet", "lists_get", "列表读取"],
  ["listLength", "lists_length", "列表长度"],
  ["listContains", "lists_contains", "列表包含"],
];

const ext3d = [
  ["setGravity", "3d_set_gravity", "设置重力"],
  ["enablePhysics", "3d_enable_physics", "启用物理"],
  ["setBounciness", "3d_set_bounciness", "设置弹力"],
  ["setFriction", "3d_set_friction", "设置摩擦力"],
  ["applyForce", "3d_apply_force", "施加力"],
  ["setMass", "3d_set_mass", "设置质量"],
  ["setRigidbody", "3d_set_rigidbody", "设为刚体"],
  ["setTrigger", "3d_set_trigger", "设为触发器"],
  ["cameraFollow", "3d_camera_follow", "摄像机跟随"],
  ["switchView", "3d_switch_view", "切换视角"],
  ["createParticles", "3d_create_particles", "创建粒子"],
  ["playAnimation", "3d_play_animation", "播放动画"],
  ["stopAnimation", "3d_stop_animation", "停止动画"],
  ["setMaterial", "3d_set_material", "设置材质"],
  ["addLight", "3d_add_light", "添加光源"],
  ["setShadow", "3d_set_shadow", "设置阴影"],
  ["play3dSound", "3d_play_3d_sound", "播放3D音效"],
  ["raycast", "3d_raycast", "射线检测"],
];

async function main() {
  await ensureDir(ROOT);

  // blocks/
  for (const [fileBase, id, title] of sensing) {
    const fp = path.join(ROOT, "src/blocks/sensing", `${fileBase}.js`);
    await ensureFile(fp, stubBlockFile({ id, title, category: "blocks/sensing" }));
  }
  for (const [fileBase, id, title] of operators) {
    const fp = path.join(ROOT, "src/blocks/operators", `${fileBase}.js`);
    await ensureFile(fp, stubBlockFile({ id, title, category: "blocks/operators" }));
  }
  for (const [fileBase, id, title] of variables) {
    const fp = path.join(ROOT, "src/blocks/variables", `${fileBase}.js`);
    await ensureFile(fp, stubBlockFile({ id, title, category: "blocks/variables" }));
  }
  for (const [fileBase, id, title] of ext3d) {
    const fp = path.join(ROOT, "src/blocks/3d", `${fileBase}.js`);
    await ensureFile(fp, stubBlockFile({ id, title, category: "blocks/3d" }));
  }

  // core/
  await ensureFile(
    path.join(ROOT, "src/core/PhysicsEngine.js"),
    `export class PhysicsEngine {\n  initialize() {}\n  setGravity() {}\n  raycast() { return null; }\n}\n`,
  );
  await ensureFile(
    path.join(ROOT, "src/core/ParticleSystem.js"),
    `export class ParticleSystem {\n  initialize() {}\n  createEmitter() { return null; }\n  dispose() {}\n}\n`,
  );
  await ensureFile(
    path.join(ROOT, "src/core/AudioSystem3D.js"),
    `export class AudioSystem3D {\n  initialize() {}\n  playAt() {}\n  stopAll() {}\n}\n`,
  );
  await ensureFile(
    path.join(ROOT, "src/core/VariableSystem.js"),
    `export class VariableSystem {\n  variables = new Map();\n  lists = new Map();\n  scope = \"global\";\n  setVariable(name, value) { this.variables.set(name, value); }\n  getVariable(name) { return this.variables.get(name); }\n  changeVariable(name, delta) { this.setVariable(name, (Number(this.getVariable(name))||0) + Number(delta)); }\n  createList(name, initialValues = []) { this.lists.set(name, [...initialValues]); }\n  getListItem(name, index) { return (this.lists.get(name)||[])[index-1]; }\n  setListItem(name, index, value) { const list = this.lists.get(name)||[]; list[index-1]=value; this.lists.set(name, list); }\n  saveToStorage() {}\n  loadFromStorage() {}\n}\n`,
  );

  // systems/
  await ensureFile(path.join(ROOT, "src/systems/physics/README.md"), "physics system\n");
  await ensureFile(path.join(ROOT, "src/systems/particles/README.md"), "particle system\n");
  await ensureFile(path.join(ROOT, "src/systems/audio/README.md"), "audio system\n");

  // examples/
  await ensureFile(path.join(ROOT, "src/examples/physics-demo.js"), "export default {};\n");
  await ensureFile(path.join(ROOT, "src/examples/particle-demo.js"), "export default {};\n");
  await ensureFile(path.join(ROOT, "src/examples/audio-demo.js"), "export default {};\n");
  await ensureFile(path.join(ROOT, "src/examples/variable-demo.js"), "export default {};\n");

  // tests/
  await ensureFile(path.join(ROOT, "tests/unit/blocks/README.md"), "unit tests for blocks\n");
  await ensureFile(path.join(ROOT, "tests/unit/core/README.md"), "unit tests for core\n");
  await ensureFile(path.join(ROOT, "tests/integration/README.md"), "integration tests\n");
  await ensureFile(path.join(ROOT, "tests/performance/README.md"), "performance tests\n");

  // docs/
  await ensureFile(path.join(ROOT, "docs/api/README.md"), "API docs\n");
  await ensureFile(path.join(ROOT, "docs/guides/README.md"), "Guides\n");
  await ensureFile(path.join(ROOT, "docs/examples/README.md"), "Examples docs\n");

  console.log("Phase3 deliverables ensured at", ROOT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

