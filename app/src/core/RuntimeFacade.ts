/**
 * RuntimeFacade：将 ExecutionEngineV2 按 7 大模块分组暴露，供 codegen / 工具 / 动态脚本统一访问。
 * 类型契约仍以 `runtime/runtimeFacade.ts` 的 RuntimeFacade 接口为准。
 */
import { executionEngineV2 } from "./runtime/executionEngineV2";
import type { ExecutionEngineV2 } from "./runtime/executionEngineV2";
const e = executionEngineV2;

function bind<K extends keyof ExecutionEngineV2>(key: K): ExecutionEngineV2[K] {
  const v = e[key];
  if (typeof v === "function") {
    return (v as (...args: unknown[]) => unknown).bind(e) as ExecutionEngineV2[K];
  }
  return v;
}

/** 1. 执行与会话（含调试/断点） */
export const execution = {
  executeFromWorkspace: bind("executeFromWorkspace"),
  executeCode: bind("executeCode"),
  beforeBlock: bind("beforeBlock"),
  shouldAbort: bind("shouldAbort"),
  yield: bind("yield"),
  pauseExecution: bind("pauseExecution"),
  resumeExecution: bind("resumeExecution"),
  stopExecution: bind("stopExecution"),
  stepInto: bind("stepInto"),
  stepOver: bind("stepOver"),
  getExecutionState: bind("getExecutionState"),
  getCurrentLine: bind("getCurrentLine"),
  getVariables: bind("getVariables"),
  setBreakpoint: bind("setBreakpoint"),
  clearBreakpoint: bind("clearBreakpoint"),
  runCloneStartScripts: bind("runCloneStartScripts"),
} as const;

/** 2. 事件总线 / 广播 */
export const events = {
  broadcast: bind("broadcast"),
  broadcastWait: bind("broadcastWait"),
  on: bind("on"),
  emit: bind("emit"),
  removeListener: bind("removeListener"),
} as const;

/** 3. 对象注册与点击（引擎世界坐标系） */
export const objects = {
  registerObject: bind("registerObject"),
  unregisterObject: bind("unregisterObject"),
  setObjectPosition: bind("setObjectPosition"),
  spriteClicked: bind("spriteClicked"),
  stageClicked: bind("stageClicked"),
  getLastClickedSpriteName: bind("getLastClickedSpriteName"),
  getLastStageClickAtMs: bind("getLastStageClickAtMs"),
} as const;

/** 4. 侦测 */
export const sensing = {
  askAndWait: bind("askAndWait"),
  getAnswer: bind("getAnswer"),
  equals: bind("equals"),
  isKeyPressed: bind("isKeyPressed"),
  isMouseDown: bind("isMouseDown"),
  getMouseX: bind("getMouseX"),
  getMouseY: bind("getMouseY"),
  getLoudness: bind("getLoudness"),
  getTimerSeconds: bind("getTimerSeconds"),
  resetTimer: bind("resetTimer"),
  getUsername: bind("getUsername"),
  getCurrentTimePart: bind("getCurrentTimePart"),
  getDaysSince2000: bind("getDaysSince2000"),
  distanceTo: bind("distanceTo"),
  isTouchingObject: bind("isTouchingObject"),
  isTouchingColor: bind("isTouchingColor"),
  isColorTouchingColor: bind("isColorTouchingColor"),
  getObjectProperty: bind("getObjectProperty"),
  setDragMode: bind("setDragMode"),
  getDragMode: bind("getDragMode"),
  videoOn: bind("videoOn"),
} as const;

/** 5. 变量与列表 */
export const variables = {
  setVariable: bind("setVariable"),
  changeVariable: bind("changeVariable"),
  getVariable: bind("getVariable"),
  createList: bind("createList"),
  addToList: bind("addToList"),
  deleteListItem: bind("deleteListItem"),
  insertListItem: bind("insertListItem"),
  replaceListItem: bind("replaceListItem"),
  getListItem: bind("getListItem"),
  getListLength: bind("getListLength"),
  listContains: bind("listContains"),
} as const;

/** 6. 物理 */
export const physics = {
  enablePhysics: bind("enablePhysics"),
  setGravity: bind("setGravity"),
  setFriction: bind("setFriction"),
  setBounciness: bind("setBounciness"),
  setMass: bind("setMass"),
  setRigidbody: bind("setRigidbody"),
  setTrigger: bind("setTrigger"),
  applyForce: bind("applyForce"),
  physicsStep: bind("physicsStep"),
  raycast: bind("raycast"),
} as const;

/** 7. 媒体：相机 / 粒子 / 3D 音频 */
export const media = {
  registerCameraControls: bind("registerCameraControls"),
  cameraFollow: bind("cameraFollow"),
  switchView: bind("switchView"),
  setOrbitControlsDisabled: bind("setOrbitControlsDisabled"),
  createParticles: bind("createParticles"),
  play3DSound: bind("play3DSound"),
  stopAllSounds: bind("stopAllSounds"),
} as const;

/** 聚合门面：与 `executionEngineV2` 实例能力等价（按模块分组） */
export const runtimeFacade = {
  execution,
  events,
  objects,
  sensing,
  variables,
  physics,
  media,
  /** 原始引擎单例（与各模块方法指向同一实例） */
  engine: executionEngineV2,
} as const;

export type RuntimeFacadeModules = typeof runtimeFacade;

/** 供非 TS 环境或动态加载：返回聚合门面 */
export function getRuntimeFacade(): typeof runtimeFacade {
  return runtimeFacade;
}
