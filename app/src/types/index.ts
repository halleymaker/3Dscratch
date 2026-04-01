// 数字孪生AI编程教育平台 - 类型定义

// 执行状态
export type ExecutionState = 'idle' | 'running' | 'paused' | 'error';

// 角色位置
export interface Position {
  x: number;
  y: number;
  z: number;
}

// 角色旋转
export interface Rotation {
  x: number;
  y: number;
  z: number;
}

// 角色数据
export interface Sprite {
  id: string;
  name: string;
  position: Position;
  rotation: Rotation;
  color: string;
  visible: boolean;
  scale: Position;
  /** Prefab/资源系统：内置资源 id（优先于 shape） */
  prefabId?: string;
  /** 兼容字段：旧版形态（将逐步迁移到 prefabId） */
  shape?: "box" | "sphere" | "capsule";
  /** 物理刚体类型（默认 static；动态用于可推动/掉落物体） */
  physicsBodyType?: "static" | "dynamic";
  /** 对象级物理参数（最小集；未设置则使用 prefab 默认/全局） */
  physics?: {
    mass?: number;
    friction?: number;
    bounciness?: number;
    trigger?: boolean;
  };
  /** 材质预设 id（可与 prefab 默认不同） */
  materialId?: string;
  /** 渲染顺序（越大越靠前），用于「移到最上层 / 下移层」 */
  renderOrder?: number;
  /** 是否为克隆体（项目精灵） */
  isClone?: boolean;
}

// =========================
// Editor：统一对象模型
// =========================
export type SceneObjectKind = "player" | "sprite";

export interface SceneObjectRef {
  kind: SceneObjectKind;
  /** player 固定为 "player"；sprite 为 sprite.id */
  id: string;
}

// 项目数据
export interface Project {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  version: string;
  scene: SceneConfig;
  sprites: Sprite[];
  blocksXml: string;
}

// 场景配置
export interface SceneConfig {
  backgroundColor: string;
  gridVisible: boolean;
  lighting: 'daytime' | 'night' | 'custom';
}

// 执行上下文
export interface ExecutionContext {
  state: ExecutionState;
  currentBlockId: string | null;
  isStopping: boolean;
}

// 积木定义
export interface BlockDefinition {
  type: string;
  message0: string;
  args0?: BlockArg[];
  colour: number;
  previousStatement?: string | null;
  nextStatement?: string | null;
}

// 积木参数
export interface BlockArg {
  type: string;
  name: string;
  value?: number | string | boolean;
  text?: string;
  colour?: string;
}

// 相机配置
export interface CameraConfig {
  position: [number, number, number];
  target: [number, number, number];
  zoom: number;
}

// 用户状态
export interface UserState {
  isLoggedIn: boolean;
  username: string | null;
}
