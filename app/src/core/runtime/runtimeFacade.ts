import type * as Blockly from "blockly";

export type RuntimeEventName =
  | "started"
  | "completed"
  | "error"
  | "paused"
  | "resumed"
  | "stopped"
  | "beforeBlock"
  | "warning"
  | "spriteClicked";

export type RuntimeListener = (data?: unknown) => void;

export interface RuntimeFacade {
  // ---- session/debug ----
  executeFromWorkspace(workspace: Blockly.Workspace): Promise<{ ok: boolean; error?: unknown }>;
  executeCode(code: string): Promise<{ ok: boolean; error?: unknown }>;
  beforeBlock(info: { blockId: string; blockType: string }): Promise<void>;
  /** Codegen Contract v1：协作式检测 stop/abort */
  shouldAbort(): boolean;
  /** Codegen Contract v1：循环内让出；stop 时抛 ExecutionAbortedError */
  yield(): Promise<void>;
  pauseExecution(): void;
  resumeExecution(): void;
  stopExecution(): void;
  stepInto(): Promise<void>;
  stepOver(): Promise<void>;
  on(event: RuntimeEventName | string, callback: RuntimeListener): void;
  emit(event: RuntimeEventName | string, data?: unknown): void;
  removeListener(event: RuntimeEventName | string, callback: RuntimeListener): void;

  // ---- events ----
  broadcast(message: string): void;
  broadcastWait(message: string): Promise<void>;

  // ---- objects ----
  registerObject(
    objectKey: string,
    getPosition: () => { x: number; y: number; z: number },
    options?: {
      getRadius?: () => number;
      getHalfExtents?: () => { x: number; y: number; z: number };
      aliases?: string[];
      physicsBodyType?: "static" | "dynamic";
      mass?: number;
      friction?: number;
      bounciness?: number;
      trigger?: boolean;
    }
  ): void;
  unregisterObject(objectKey: string): void;
  spriteClicked(objectKeyOrAlias: string): void;
  stageClicked(): void;

  // ---- sensing ----
  askAndWait(question: string): Promise<void>;
  getAnswer(): string;
  /** Scratch 式相等（数字与数字字符串等） */
  equals(a: unknown, b: unknown): boolean;
  isKeyPressed(key: string): boolean;
  isMouseDown(): boolean;
  getMouseX(): number;
  getMouseY(): number;
  getLoudness(): number;
  getTimerSeconds(): number;
  resetTimer(): void;
  getUsername(): string;
  getCurrentTimePart(part: "minute" | "hour" | "second" | "day" | "month" | "year" | "weekday"): number;
  getDaysSince2000(): number;
  distanceTo(target: string): number;
  isTouchingObject(target: string): boolean;
  isTouchingColor(hex: string): boolean;
  isColorTouchingColor(hex1: string, hex2: string): boolean;
  getObjectProperty(name: string, prop: "x" | "y" | "z"): number;
  /** 写入精灵/玩家位置（权威在 Store；见 State & Binding v1） */
  setObjectPosition(key: string, x: number, y: number, z: number): void;
  setDragMode(mode: "draggable" | "not draggable"): void;
  getDragMode(): "draggable" | "not draggable";
  videoOn(what: "motion" | "direction", where: "sprite" | "stage"): number;

  // ---- physics ----
  enablePhysics(enabled: boolean): void;
  setGravity(value: number): void;
  setFriction(value: number): void;
  setBounciness(value: number): void;
  setMass(value: number): void;
  setRigidbody(enabled: boolean): void;
  setTrigger(enabled: boolean): void;
  applyForce(x: number, y: number, z: number): void;
  physicsStep(deltaSeconds: number): void;
  raycast(start: { x: number; y: number; z: number }, end: { x: number; y: number; z: number }): boolean;

  // ---- camera (milestone 3) ----
  cameraFollow(targetKey: string): void;
  switchView(mode: "fp" | "tp" | "orbit"): void;
  setOrbitControlsDisabled(disabled: boolean): void;

  // ---- particles & audio (milestone 4) ----
  createParticles(type: "spark" | "smoke", count: number, position?: { x: number; y: number; z: number }): string | null;
  play3DSound(name: string, position: { x: number; y: number; z: number }): string | null;
  stopAllSounds(): void;

  // ---- variables/lists ----
  setVariable(name: string, value: unknown): void;
  changeVariable(name: string, delta: unknown): void;
  getVariable(name: string): unknown;
  createList(name: string): void;
  addToList(name: string, value: unknown): void;
  deleteListItem(name: string, index1Based: unknown): void;
  insertListItem(name: string, index1Based: unknown, value: unknown): void;
  replaceListItem(name: string, index1Based: unknown, value: unknown): void;
  getListItem(name: string, index1Based: unknown): unknown;
  getListLength(name: string): number;
  listContains(name: string, value: unknown): boolean;
}

