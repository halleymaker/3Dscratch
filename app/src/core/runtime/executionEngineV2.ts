import * as Blockly from 'blockly';
import { javascriptGenerator, Order } from 'blockly/javascript';
import { useStore } from '@/store/useStore';
import { VariableSystem } from '@/core/variables/variableSystem';
import { PhysicsManager } from '@/core/physics/physicsManager';
import type { RuntimeFacade } from '@/core/runtime/runtimeFacade';
import { CameraSystem, type CameraControlsApi, type CameraViewMode } from '@/core/camera/cameraSystem';
import { AudioSystem3D } from '@/core/audio/audioSystem3d';
import { RuntimeEventBus } from '@/core/events/runtimeEventBus';
import { RuntimeEventTypes, type RuntimeEventEnvelope } from '@/core/events/runtimeEventTypes';
import {
  applyEnvelopeToReadModel,
  createEventReadModel,
  type EventReadModelSnapshot,
} from '@/core/events/eventReadModel';
import { scratchLikeEquals } from '@/core/runtime/scratchEquals';

export type ExecutionStateV2 = 'idle' | 'running' | 'paused' | 'stopped' | 'error';

export interface ExecutionResult {
  ok: boolean;
  error?: unknown;
}

type Listener = (data?: unknown) => void;

export interface BeforeBlockInfo {
  blockId: string;
  blockType: string;
}

/**
 * Codegen Contract v1：stop/abort 时 `beforeBlock` / `yield` 抛出；可用 `instanceof` 识别。
 */
export class ExecutionAbortedError extends Error {
  override readonly name = "ExecutionAbortedError";
  constructor(message = "Execution stopped") {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * 里程碑2执行引擎V2（最小可用版本）
 * - 通过代码生成器注入 `await __engine__.beforeBlock(...)` 来实现：
 *   - 当前积木高亮（currentBlockId）
 *   - 暂停/恢复
 *   - 断点（按“执行步”/line）
 *   - 单步（stepOver/stepInto：当前阶段等价）
 */
export class ExecutionEngineV2 implements RuntimeFacade {
  private state: ExecutionStateV2 = 'idle';
  private listeners = new Map<string, Set<Listener>>();

  private abortController: AbortController | null = null;

  private pausedResolver: (() => void) | null = null;
  private pausedPromise: Promise<void> | null = null;

  private breakpoints = new Set<number>();
  private currentLine = 0;

  private stepMode = false;
  private stepsToRun = 0;

  private workspace: Blockly.Workspace | null = null;
  private legacyPlayerController: unknown | null = null;

  private scripts = new Map<string, string>(); // hatBlockId -> generated code

  private broadcastHandlers = new Map<string, Set<string>>(); // message -> hatBlockIds
  private keyHandlers = new Map<string, Set<string>>(); // key -> hatBlockIds
  private anyKeyHandlers = new Set<string>(); // hatBlockIds
  private timerThresholdHandlers: Array<{ hatId: string; seconds: number }> = [];
  private loudnessThresholdHandlers: Array<{ hatId: string; threshold: number }> = [];

  private runningTasks = new Set<Promise<void>>();

  private timerStartMs = 0;
  private timersIntervalId: number | null = null;

  private keydownListener: ((e: KeyboardEvent) => void) | null = null;

  private audioStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private loudnessIntervalId: number | null = null;
  private currentLoudness = 0;

  private objects = new Map<
    string,
    {
      getPosition: () => { x: number; y: number; z: number };
      getRadius?: () => number;
      getHalfExtents?: () => { x: number; y: number; z: number };
    }
  >(); // name -> object data
  private objectAliases = new Map<string, string>(); // alias -> objectKey
  private objectKeyToAliases = new Map<string, Set<string>>(); // objectKey -> aliases
  private clickHandlers = new Set<string>(); // event_whenthisspriteclicked hat ids
  private stageClickHandlers = new Set<string>(); // event_whenstageclicked hat ids
  private distanceHandlers: Array<{ hatId: string; targetExpr: string; distanceExpr: string }> = [];
  private proximityHandlers: Array<{ hatId: string; targetExpr: string; distanceExpr: string }> = [];
  private collisionHandlers: Array<{ hatId: string; targetExpr: string }> = [];
  private spatialIntervalId: number | null = null;

  private lastClickedSpriteName: string | null = null;
  private lastStageClickAtMs = 0;

  /** 当作为克隆体启动时 —— 帽子脚本 id 列表 */
  private cloneHatIds: string[] = [];

  // Phase3：变量/列表（最小可用：全局）
  private variableSystem = new VariableSystem();

  // Phase3：询问/回答（应用内覆盖层；无 Store 时回退 window.prompt，便于单测）
  private lastAnswer: string = "";
  private askWaitResolve: ((value: string) => void) | null = null;

  // Phase3：输入状态（键盘/鼠标）
  private pressedKeys = new Set<string>();
  private keyupListener: ((e: KeyboardEvent) => void) | null = null;
  private mouseDown = false;
  private mousedownListener: ((e: MouseEvent) => void) | null = null;
  private mouseupListener: ((e: MouseEvent) => void) | null = null;
  private mousemoveListener: ((e: MouseEvent) => void) | null = null;
  private mouseX = 0;
  private mouseY = 0;
  private dragMode: "draggable" | "not draggable" = "not draggable";

  // Phase3：视频侦测（最小可用：运动量）
  private videoStream: MediaStream | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private videoCtx: CanvasRenderingContext2D | null = null;
  private videoIntervalId: number | null = null;
  private videoPrevData: Uint8ClampedArray | null = null;
  private videoMotion = 0; // 0~100
  private videoDirection = 0; // 预留：方向

  /** Store 已写入玩家位姿，下一帧 physicsStep 需先把玩家刚体与 Store 对齐 */
  private pendingPlayerPhysicsSync = false;

  /** 物理步进 → Store 写回：用于 epsilon 去抖（key: sprite id 或 `__player__`） */
  private lastPhysicsWrittenPos = new Map<string, { x: number; y: number; z: number }>();
  private static readonly PHYS_TO_STORE_EPS_SQ = 1e-6;

  // Phase3：物理系统（cannon-es）
  private physics = new PhysicsManager();

  // 里程碑3：相机系统（门面 + Scene 最小 API）
  private cameraSystem = new CameraSystem({
    resolveObjectPosition: (keyOrAlias) => {
      const raw = String(keyOrAlias ?? "").trim();
      const key = this.resolveObjectKey(raw) ?? raw;
      const obj = this.objects.get(key);
      const p = obj?.getPosition();
      return p ? { x: p.x, y: p.y, z: p.z } : null;
    },
  });

  // 里程碑4：3D 音频系统（WebAudio + PannerNode）
  private audio3d = new AudioSystem3D(() => {
    const p = useStore.getState().player?.position;
    return { x: p?.x ?? 0, y: p?.y ?? 0, z: p?.z ?? 0 };
  });

  /** Event Bus v1：统一运行时事件 + Sensing 读模型 */
  private runtimeBus = new RuntimeEventBus();
  private eventReadModel: EventReadModelSnapshot = createEventReadModel();
  private nextBroadcastWaitId = 0;
  private broadcastWaitResolvers = new Map<number, () => void>();

  constructor() {
    this.wireEventBusV1();
  }

  /** 同步更新 Read Model，再异步派发总线（Hat 仅监听 bus，且需 state===running） */
  private emitRuntime(envelope: RuntimeEventEnvelope): void {
    applyEnvelopeToReadModel(this.eventReadModel, envelope);
    this.runtimeBus.emit(envelope);
  }

  private wireEventBusV1(): void {
    this.runtimeBus.on(RuntimeEventTypes.INPUT_KEY_DOWN, (e) => {
      if (this.state !== 'running') return;
      const p = e.payload as { key?: string };
      const mapped = String(p?.key ?? '');
      const hatsForKey = this.keyHandlers.get(mapped);
      if (hatsForKey) Array.from(hatsForKey).forEach((id) => void this.runHatScript(id));
      Array.from(this.anyKeyHandlers).forEach((id) => void this.runHatScript(id));
    });
    this.runtimeBus.on(RuntimeEventTypes.SCENE_SPRITE_CLICKED, (e) => {
      if (this.state !== 'running') return;
      const p = e.payload as { spriteKey?: string };
      const key = String(p?.spriteKey ?? '');
      const playerName = useStore.getState().player?.name ?? '角色1';
      if (key !== playerName && key !== '角色1' && key !== 'player') return;
      Array.from(this.clickHandlers).forEach((id) => void this.runHatScript(id));
    });
    this.runtimeBus.on(RuntimeEventTypes.SCENE_STAGE_CLICKED, () => {
      if (this.state !== 'running') return;
      Array.from(this.stageClickHandlers).forEach((id) => void this.runHatScript(id));
    });
    this.runtimeBus.on(RuntimeEventTypes.PHYSICS_COLLISION, (e) => {
      if (this.state !== 'running') return;
      const p = e.payload as { aKey?: string; bKey?: string };
      if (!p?.aKey || !p?.bKey) return;
      this.tryDispatchPhysicsCollisionHats({ a: p.aKey, b: p.bKey });
    });
    this.runtimeBus.on(RuntimeEventTypes.RUNTIME_TIMER_THRESHOLD, (e) => {
      if (this.state !== 'running') return;
      const p = e.payload as { hatId?: string };
      const id = String(p?.hatId ?? '');
      if (id) void this.runHatScript(id);
    });
    this.runtimeBus.on(RuntimeEventTypes.AUDIO_LOUDNESS_THRESHOLD, (e) => {
      if (this.state !== 'running') return;
      const p = e.payload as { hatId?: string };
      const id = String(p?.hatId ?? '');
      if (id) void this.runHatScript(id);
    });
    this.runtimeBus.on(RuntimeEventTypes.RUNTIME_BROADCAST, (e) => {
      void this.handleRuntimeBroadcast(e);
    });
  }

  /** 广播帽子仅由此处派发；`broadcastWait` 通过 meta.broadcastWaitId 在结束后 resolve */
  private async handleRuntimeBroadcast(e: RuntimeEventEnvelope): Promise<void> {
    const waitId = e.meta?.broadcastWaitId;
    const finishBroadcastWait = () => {
      if (waitId === undefined) return;
      const resolve = this.broadcastWaitResolvers.get(waitId);
      if (resolve) {
        this.broadcastWaitResolvers.delete(waitId);
        resolve();
      }
    };

    try {
      if (this.state !== 'running') return;
      const p = e.payload as { message?: string };
      const msg = String(p?.message ?? '');
      const hats = this.broadcastHandlers.get(msg);
      if (!hats?.size) return;
      await Promise.all(Array.from(hats).map((hatId) => this.runHatScript(hatId)));
    } finally {
      finishBroadcastWait();
    }
  }

  /** 物理引擎碰撞事件：按碰撞帽子目标表达式派发（与空间轮询 AABB 路径独立） */
  private tryDispatchPhysicsCollisionHats(evt: { a: string; b: string }): void {
    const playerKeys = new Set(
      ['角色1', 'player', useStore.getState().player?.name ?? ''].map((s) => String(s ?? '').trim()).filter(Boolean)
    );
    this.collisionHandlers.forEach(({ hatId, targetExpr }) => {
      const targetName = this.evalHatExprString(targetExpr).trim();
      if (!targetName) return;
      const keys = new Set([evt.a, evt.b]);
      if (!keys.has(targetName)) return;
      const hasPlayer = [...playerKeys].some((k) => keys.has(k));
      if (!hasPlayer) return;
      void this.runHatScript(hatId);
    });
  }

  private evalHatExprString(expr: string): string {
    try {
      const fn = new Function('__player', '__engine__', `return (${expr});`);
      return String(fn(this.legacyPlayerController, this));
    } catch {
      return '';
    }
  }

  private clearPendingBroadcastWaits(): void {
    for (const resolve of this.broadcastWaitResolvers.values()) {
      resolve();
    }
    this.broadcastWaitResolvers.clear();
  }

  /** Sensing：事件态只读快照（lastBroadcast / 碰撞对 / 视频运动量等） */
  getEventReadModel(): Readonly<EventReadModelSnapshot> {
    return this.eventReadModel;
  }

  getExecutionState(): ExecutionStateV2 {
    return this.state;
  }

  getCurrentLine(): number {
    return this.currentLine;
  }

  // 预留：后续把生成代码变量同步到这里
  getVariables(): Map<string, unknown> {
    return new Map();
  }

  // ---------------- Phase3: Variables ----------------
  setVariable(name: string, value: unknown): void {
    this.variableSystem.setVariable(name, value);
  }

  changeVariable(name: string, delta: unknown): void {
    this.variableSystem.changeVariable(name, delta);
  }

  getVariable(name: string): unknown {
    return this.variableSystem.getVariable(name);
  }

  createList(name: string): void {
    this.variableSystem.createList(name, []);
  }

  addToList(name: string, value: unknown): void {
    this.variableSystem.addToList(name, value);
  }

  deleteListItem(name: string, index1Based: unknown): void {
    this.variableSystem.deleteListItem(name, index1Based);
  }

  insertListItem(name: string, index1Based: unknown, value: unknown): void {
    this.variableSystem.insertListItem(name, index1Based, value);
  }

  replaceListItem(name: string, index1Based: unknown, value: unknown): void {
    this.variableSystem.setListItem(name, index1Based, value);
  }

  getListItem(name: string, index1Based: unknown): unknown {
    return this.variableSystem.getListItem(name, index1Based);
  }

  getListLength(name: string): number {
    return this.variableSystem.getListLength(name);
  }

  listContains(name: string, value: unknown): boolean {
    return this.variableSystem.listContains(name, value);
  }

  // ---------------- Phase3: Sensing ----------------
  equals(a: unknown, b: unknown): boolean {
    return scratchLikeEquals(a, b);
  }

  /** 由询问覆盖层在用户提交时调用 */
  finishRuntimeAsk(answer: string): void {
    if (!this.askWaitResolve) return;
    const r = this.askWaitResolve;
    this.askWaitResolve = null;
    useStore.getState().setRuntimeAsk(null);
    r(String(answer ?? ""));
  }

  private cancelPendingAsk(): void {
    if (!this.askWaitResolve) return;
    const r = this.askWaitResolve;
    this.askWaitResolve = null;
    useStore.getState().setRuntimeAsk(null);
    r("");
  }

  async askAndWait(question: string): Promise<void> {
    const q = String(question ?? "");
    const openAsk = useStore.getState().setRuntimeAsk;
    if (typeof openAsk === "function") {
      if (this.shouldAbort()) throw new ExecutionAbortedError();
      if (this.askWaitResolve) this.cancelPendingAsk();
      const answer = await new Promise<string>((resolve) => {
        this.askWaitResolve = resolve;
        openAsk({ question: q });
      });
      this.lastAnswer = String(answer ?? "");
      return;
    }
    const ans = window.prompt(q) ?? "";
    this.lastAnswer = String(ans);
  }

  getAnswer(): string {
    return this.lastAnswer;
  }

  isKeyPressed(key: string): boolean {
    const k = String(key ?? "").toLowerCase();
    if (!k) return false;
    if (k === "any") return this.pressedKeys.size > 0;
    return this.pressedKeys.has(k);
  }

  isMouseDown(): boolean {
    return this.mouseDown;
  }

  getMouseX(): number {
    return this.mouseX;
  }

  getMouseY(): number {
    return this.mouseY;
  }

  getLoudness(): number {
    return this.currentLoudness;
  }

  // Phase3：视频 on（motion/direction）
  videoOn(what: "motion" | "direction", _where: "sprite" | "stage"): number {
    void this.ensureVideoProcessing();
    return what === "direction" ? this.videoDirection : this.videoMotion;
  }

  // Phase3：拖拽模式（最小可用：仅存储状态；后续接 3D 拖拽交互）
  setDragMode(mode: "draggable" | "not draggable"): void {
    this.dragMode = mode;
  }

  getDragMode(): "draggable" | "not draggable" {
    return this.dragMode;
  }

  // Phase3：用户名（最小可用）
  getUsername(): string {
    try {
      const v = (globalThis as unknown as { localStorage?: Storage }).localStorage?.getItem?.("edu3d_username");
      return v ?? "guest";
    } catch {
      return "guest";
    }
  }

  // Phase3：当前时间
  getCurrentTimePart(part: "minute" | "hour" | "second" | "day" | "month" | "year" | "weekday"): number {
    const d = new Date();
    switch (part) {
      case "minute": return d.getMinutes();
      case "hour": return d.getHours();
      case "second": return d.getSeconds();
      case "day": return d.getDate();
      case "month": return d.getMonth() + 1;
      case "year": return d.getFullYear();
      case "weekday": return d.getDay();
      default: return 0;
    }
  }

  // Phase3：2000年至今的天数
  getDaysSince2000(): number {
    const start = Date.UTC(2000, 0, 1);
    const now = Date.now();
    return Math.floor((now - start) / (1000 * 60 * 60 * 24));
  }

  // Phase3：到目标距离（目标：鼠标指针/角色名）
  distanceTo(target: string): number {
    const t = String(target ?? "").trim();
    const playerObj = this.objects.get("角色1") ?? this.objects.get("player");
    const playerPos = playerObj?.getPosition();
    if (!playerPos) return 0;

    if (t === "_mouse_" || t === "鼠标指针") {
      // 最小可用：用屏幕坐标距离近似（后续接相机射线->世界坐标）
      const dx = this.mouseX;
      const dy = this.mouseY;
      return Math.sqrt(dx * dx + dy * dy);
    }

    const key = this.resolveObjectKey(t);
    const targetPos = key ? this.objects.get(key)?.getPosition() : undefined;
    if (!targetPos) return 0;
    const dx = playerPos.x - targetPos.x;
    const dy = playerPos.y - targetPos.y;
    const dz = playerPos.z - targetPos.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  // Phase3：碰到对象？（使用 AABB 优先，回退包围球）
  isTouchingObject(target: string): boolean {
    const t = String(target ?? "").trim();
    const playerObj = this.objects.get("角色1") ?? this.objects.get("player");
    const key = this.resolveObjectKey(t);
    const targetObj = key ? this.objects.get(key) : undefined;
    if (!playerObj || !targetObj) return false;
    const p1 = playerObj.getPosition();
    const p2 = targetObj.getPosition();
    const he1 = playerObj.getHalfExtents?.();
    const he2 = targetObj.getHalfExtents?.();
    const aabbHit = he1 && he2
      ? (Math.abs(p1.x - p2.x) < (he1.x + he2.x)
        && Math.abs(p1.y - p2.y) < (he1.y + he2.y)
        && Math.abs(p1.z - p2.z) < (he1.z + he2.z))
      : null;
    const r1 = playerObj.getRadius?.() ?? 0.85;
    const r2 = targetObj.getRadius?.() ?? 0.85;
    const dx = p1.x - p2.x;
    const dy = p1.y - p2.y;
    const dz = p1.z - p2.z;
    const sphereHit = Math.sqrt(dx * dx + dy * dy + dz * dz) < (r1 + r2);
    return Boolean(aabbHit ?? sphereHit);
  }

  // ---------------- Phase3: Color sensing ----------------
  private normalizeHexColor(input: string): string {
    const v = String(input ?? "").trim().toLowerCase();
    if (!v) return "";
    if (v.startsWith("#") && (v.length === 7 || v.length === 4)) return v;
    // 支持不带 # 的 6 位
    if (/^[0-9a-f]{6}$/.test(v)) return `#${v}`;
    return v;
  }

  private getObjectHexColor(name: string): string {
    const n = String(name ?? "").trim();
    const state = useStore.getState();
    const resolved = this.resolveObjectKey(n) ?? n;
    if (resolved === "角色1" || resolved === "player" || n === state.player?.name) {
      return this.normalizeHexColor(state.player?.color ?? "");
    }
    const sprite =
      state.project?.sprites?.find((s) => s.id === resolved) ??
      state.project?.sprites?.find((s) => s.name === n);
    return this.normalizeHexColor(sprite?.color ?? "");
  }

  /** 碰到颜色？—— 最小可用：碰到“任意对象”且该对象颜色匹配 */
  isTouchingColor(hex: string): boolean {
    const targetHex = this.normalizeHexColor(hex);
    if (!targetHex) return false;
    // 遍历所有注册对象（排除玩家自身）
    for (const key of this.objects.keys()) {
      if (key === "角色1" || key === "player") continue;
      if (!this.isTouchingObject(key)) continue;
      if (this.getObjectHexColor(key) === targetHex) return true;
    }
    return false;
  }

  /** 颜色A碰到颜色B？—— 最小可用：如果玩家颜色为 A，则检测 touchingColor(B)，反之亦然 */
  isColorTouchingColor(hex1: string, hex2: string): boolean {
    const c1 = this.normalizeHexColor(hex1);
    const c2 = this.normalizeHexColor(hex2);
    if (!c1 || !c2) return false;
    const playerHex = this.getObjectHexColor("角色1");
    if (playerHex === c1) return this.isTouchingColor(c2);
    if (playerHex === c2) return this.isTouchingColor(c1);
    // 如果玩家颜色与两者都不匹配，则退化为：任意对象颜色 c1 与任意对象颜色 c2 是否互相接触（暂不实现复杂 O(n^2)）
    return false;
  }

  // Phase3：对象属性读取（x/y/z）
  getObjectProperty(name: string, prop: "x" | "y" | "z"): number {
    const raw = String(name ?? "").trim();
    const key = this.resolveObjectKey(raw) ?? raw;
    const obj = this.objects.get(key);
    const p = obj?.getPosition();
    if (!p) return 0;
    return prop === "x" ? p.x : prop === "y" ? p.y : p.z;
  }

  /**
   * State & Binding v1：transform 类写入统一入口（权威在 Store）。
   * 玩家 → setPlayerPosition；项目精灵 → updateProjectSpriteById。
   * 物理启用时玩家位姿变更会标记 pending，下一帧 step 前同步刚体。
   */
  setObjectPosition(objectKeyOrAlias: string, x: number, y: number, z: number): void {
    // Runtime 权威写入：仅 running 时允许
    if (this.state !== "running") return;
    const px = Number(x);
    const py = Number(y);
    const pz = Number(z);
    if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz)) return;

    const raw = String(objectKeyOrAlias ?? "").trim();
    const key = this.resolveObjectKey(raw) ?? raw;
    const state = useStore.getState();
    const player = state.player;
    const playerName = player?.name ?? "角色1";

    const isPlayer =
      key === "角色1" ||
      key === "player" ||
      key === player?.id ||
      key === playerName ||
      raw === playerName;

    if (isPlayer) {
      // 统一走 editorSlice gate（source=runtime）
      const updateObject = (state as unknown as { updateObject?: (ref: any, patch: any, opts?: any) => void }).updateObject;
      if (typeof updateObject === "function") {
        updateObject({ kind: "player", id: "player" }, { position: { x: px, y: py, z: pz } }, { recordHistory: false, source: "runtime" });
      } else {
        state.setPlayerPosition({ x: px, y: py, z: pz });
      }
      if (this.physics.isEnabled()) {
        this.pendingPlayerPhysicsSync = true;
      }
      return;
    }

    const sprite =
      state.project?.sprites?.find((s) => s.id === key) ??
      state.project?.sprites?.find((s) => s.name === raw);
    if (sprite) {
      const updateObject = (state as unknown as { updateObject?: (ref: any, patch: any, opts?: any) => void }).updateObject;
      if (typeof updateObject === "function") {
        updateObject({ kind: "sprite", id: sprite.id }, { position: { x: px, y: py, z: pz } }, { recordHistory: false, source: "runtime" });
      } else {
        state.updateProjectSpriteById(sprite.id, { position: { x: px, y: py, z: pz } });
      }
      if (this.physics.isEnabled()) {
        this.physics.syncBodyFromStoreKey(sprite.id);
      }
    }
  }

  private posDeltaSq(
    a: { x: number; y: number; z: number },
    b: { x: number; y: number; z: number }
  ): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const dz = a.z - b.z;
    return dx * dx + dy * dy + dz * dz;
  }

  private resolveObjectKey(input: string): string | null {
    const v = String(input ?? "").trim();
    if (!v) return null;
    if (this.objects.has(v)) return v;
    const mapped = this.objectAliases.get(v);
    if (mapped && this.objects.has(mapped)) return mapped;
    return null;
  }

  resetTimer(): void {
    this.timerStartMs = performance.now();
  }

  // ---------------- Phase3: Physics ----------------
  setGravity(value: number): void {
    this.physics.setGravity(Number(value));
  }

  enablePhysics(enabled: boolean): void {
    const on = Boolean(enabled);
    if (!on) {
      this.lastPhysicsWrittenPos.clear();
    }
    this.physics.enable(on, {
      playerKey: "player",
      getPlayerPos: () => {
        const p = useStore.getState().player.position;
        return { x: p.x, y: p.y, z: p.z };
      },
      setPlayerPos: (p) => useStore.getState().setPlayerPosition(p),
      onCollision: (evt) => {
        this.emit("collision", evt);
        this.emitRuntime({
          type: RuntimeEventTypes.PHYSICS_COLLISION,
          ts: Date.now(),
          source: "physics",
          payload: { aKey: evt.a, bKey: evt.b },
        });
      },
    });
  }

  setBounciness(value: number): void {
    this.physics.setBounciness(Number(value));
  }

  setFriction(value: number): void {
    this.physics.setFriction(Number(value));
  }

  applyForce(x: number, y: number, z: number): void {
    this.physics.applyForce({ x: Number(x), y: Number(y), z: Number(z) });
  }

  setMass(value: number): void {
    this.physics.setMass(Number(value));
  }

  setRigidbody(enabled: boolean): void {
    this.physics.setRigidbody(Boolean(enabled));
  }

  setTrigger(enabled: boolean): void {
    this.physics.setTrigger(Boolean(enabled));
  }

  physicsStep(deltaSeconds: number): void {
    if (this.state !== "running") return;
    if (!this.physics.isEnabled()) return;
    if (this.pendingPlayerPhysicsSync) {
      this.physics.syncPlayerBodyFromStore();
      this.pendingPlayerPhysicsSync = false;
    }
    const eps = ExecutionEngineV2.PHYS_TO_STORE_EPS_SQ;
    this.physics.step(deltaSeconds, (result) => {
      const store = useStore.getState();
      const last = this.lastPhysicsWrittenPos;

      const pk = "__player__";
      const ppos = result.player;
      if (!last.has(pk) || this.posDeltaSq(ppos, last.get(pk)!) >= eps) {
        const updateObject = (store as unknown as { updateObject?: (ref: any, patch: any, opts?: any) => void }).updateObject;
        if (typeof updateObject === "function") {
          updateObject({ kind: "player", id: "player" }, { position: ppos }, { recordHistory: false, source: "runtime" });
        } else {
          store.setPlayerPosition(ppos);
        }
        last.set(pk, { ...ppos });
      }

      const batch: Array<{ id: string; patch: { position: { x: number; y: number; z: number } } }> = [];
      for (const row of result.dynamicSprites) {
        const cur = { x: row.x, y: row.y, z: row.z };
        const prev = last.get(row.objectKey);
        if (!prev || this.posDeltaSq(cur, prev) >= eps) {
          batch.push({ id: row.objectKey, patch: { position: cur } });
          last.set(row.objectKey, { ...cur });
        }
      }
      if (batch.length) {
        const updateObject = (store as unknown as { updateObject?: (ref: any, patch: any, opts?: any) => void }).updateObject;
        if (typeof updateObject === "function") {
          batch.forEach((row) => {
            updateObject({ kind: "sprite", id: row.id }, row.patch, { recordHistory: false, source: "runtime" });
          });
        } else {
          store.updateProjectSpritesById(batch);
        }
      }
    });
  }

  raycast(start: { x: number; y: number; z: number }, end: { x: number; y: number; z: number }): boolean {
    return this.physics.raycast(start, end).hit;
  }

  // ---------------- Milestone 3: Camera ----------------
  registerCameraControls(api: CameraControlsApi | null): void {
    this.cameraSystem.registerControls(api);
  }

  /** 编辑器交互期间（如拖拽 gizmo）禁用 OrbitControls */
  setOrbitControlsDisabled(disabled: boolean): void {
    this.cameraSystem.setControlsDisabled(Boolean(disabled));
  }

  cameraFollow(targetKey: string): void {
    this.cameraSystem.cameraFollow(String(targetKey ?? ""));
  }

  switchView(mode: CameraViewMode): void {
    const m = String(mode ?? "orbit") as CameraViewMode;
    if (m !== "fp" && m !== "tp" && m !== "orbit") {
      this.cameraSystem.switchView("orbit");
      return;
    }
    this.cameraSystem.switchView(m);
  }

  // ---------------- Milestone 4: Particles & Audio ----------------
  createParticles(type: "spark" | "smoke", count: number, position?: { x: number; y: number; z: number }): string | null {
    try {
      const t = (String(type ?? "spark") === "smoke" ? "smoke" : "spark") as "spark" | "smoke";
      const c = Math.max(0, Math.min(5000, Math.floor(Number(count ?? 0))));
      const p = position ?? useStore.getState().player.position;
      const ttlMs = t === "smoke" ? 2000 : 1200;
      const add = (useStore.getState() as unknown as { addParticles?: (v: any) => string }).addParticles;
      if (!add) return null;
      return add({ type: t, count: c, position: { x: p.x, y: p.y, z: p.z }, ttlMs });
    } catch {
      return null;
    }
  }

  play3DSound(name: string, position: { x: number; y: number; z: number }): string | null {
    const n = String(name ?? "").trim() || "beep";
    const p = position ?? { x: 0, y: 0, z: 0 };
    return this.audio3d.play3DSound(n, { x: Number(p.x), y: Number(p.y), z: Number(p.z) });
  }

  stopAllSounds(): void {
    this.audio3d.stopAllSounds();
  }

  on(event: string, callback: Listener): void {
    const set = this.listeners.get(event) ?? new Set();
    set.add(callback);
    this.listeners.set(event, set);
  }

  emit(event: string, data?: unknown): void {
    this.listeners.get(event)?.forEach((cb) => cb(data));
  }

  removeListener(event: string, callback: Listener): void {
    this.listeners.get(event)?.delete(callback);
  }

  setBreakpoint(line: number): void {
    if (Number.isFinite(line) && line > 0) this.breakpoints.add(line);
  }

  clearBreakpoint(line: number): void {
    this.breakpoints.delete(line);
  }

  pauseExecution(): void {
    if (this.state !== 'running') return;
    this.state = 'paused';
    useStore.getState().pauseExecution();
    this.emit('paused');
  }

  resumeExecution(): void {
    if (this.state !== 'paused') return;
    this.state = 'running';
    useStore.getState().resumeExecution();
    this.emit('resumed');

    if (this.pausedResolver) {
      this.pausedResolver();
      this.pausedResolver = null;
      this.pausedPromise = null;
    }
  }

  stopExecution(): void {
    if (this.state === 'idle') return;
    this.cancelPendingAsk();
    this.pendingPlayerPhysicsSync = false;
    this.lastPhysicsWrittenPos.clear();
    this.state = 'stopped';
    const store = useStore.getState();
    store.stopExecution();
    store.setCurrentBlockId(null);
    store.clearPlayerBubble?.();
    (store as unknown as { cancelPendingHistory?: () => void }).cancelPendingHistory?.();
    (store as unknown as { setHoveredObject?: (r: any) => void }).setHoveredObject?.(null);
    this.emit('stopped');

    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }

    this.teardownEventRuntime();
    // 停止时关闭物理（避免后台 step）
    this.physics.enable(false, {
      getPlayerPos: () => ({ x: 0, y: 0, z: 0 }),
    });
    this.cameraSystem.stop();
    this.stopAllSounds();
    (useStore.getState() as unknown as { clearParticles?: () => void }).clearParticles?.();
    void this.audio3d.teardown();

    if (this.pausedResolver) {
      this.pausedResolver();
      this.pausedResolver = null;
      this.pausedPromise = null;
    }

    // Execution Pipeline 阶段 4：释放总线订阅后按会话重建（下一轮 execute 仍可用）
    this.runtimeBus.clearAllListeners();
    this.wireEventBusV1();
    // 恢复选中（提升编辑体验）
    (useStore.getState() as unknown as { restoreSelectionAfterRun?: () => void }).restoreSelectionAfterRun?.();
    // 记为一次“运行结束”（用户手动停止）
    (useStore.getState() as unknown as { runtimeCompleted?: (ok: boolean, error?: unknown) => void }).runtimeCompleted?.(true);
  }

  async stepOver(): Promise<void> {
    // 目前没有过程/函数栈，stepOver/stepInto 行为一致
    return this.stepInto();
  }

  async stepInto(): Promise<void> {
    if (this.state !== 'paused') return;
    this.stepMode = true;
    this.stepsToRun = 1;
    this.resumeExecution();
  }

  /**
   * 由生成代码调用：每个语句积木执行前都会触发。
   */
  /** Codegen Contract v1：长循环内应周期性 `await __engine__.yield()` */
  async yield(): Promise<void> {
    if (this.shouldAbort()) {
      throw new ExecutionAbortedError();
    }
    await Promise.resolve();
    if (this.shouldAbort()) {
      throw new ExecutionAbortedError();
    }
  }

  /** 会话已停止、出错或 AbortSignal 已触发 */
  shouldAbort(): boolean {
    return (
      this.state === "stopped" ||
      this.state === "error" ||
      Boolean(this.abortController?.signal.aborted)
    );
  }

  async beforeBlock(info: BeforeBlockInfo): Promise<void> {
    if (this.state === 'stopped' || this.state === 'error' || this.abortController?.signal.aborted) {
      throw new ExecutionAbortedError();
    }

    this.currentLine += 1;
    useStore.getState().setCurrentBlockId(info.blockId);
    this.emit('beforeBlock', { ...info, line: this.currentLine });

    // 断点触发：进入暂停
    if (this.breakpoints.has(this.currentLine)) {
      this.pauseExecution();
    }

    // 单步：如果刚跑完规定步数，下一次进入 beforeBlock 时会再次暂停
    if (this.stepMode && this.stepsToRun <= 0) {
      this.pauseExecution();
    }

    // 如果暂停，则等待恢复
    if (this.state === 'paused') {
      if (!this.pausedPromise) {
        this.pausedPromise = new Promise<void>((resolve) => {
          this.pausedResolver = resolve;
        });
      }
      await this.pausedPromise;
    }

    // 释放一个单步额度（从“当前要执行的积木”开始算一步）
    if (this.stepMode && this.stepsToRun > 0) {
      this.stepsToRun -= 1;
      if (this.stepsToRun <= 0) {
        // 让下一次 beforeBlock 自动再次 pause
      }
    }
  }

  async executeCode(code: string): Promise<ExecutionResult> {
    const store = useStore.getState();

    // 如果正在执行，先停止
    if (this.state === 'running' || this.state === 'paused') {
      this.stopExecution();
    }

    this.currentLine = 0;
    this.stepMode = false;
    this.stepsToRun = 0;

    (store as unknown as { saveSelectionBeforeRun?: () => void }).saveSelectionBeforeRun?.();
    (store as unknown as { resetEditorTransients?: () => void }).resetEditorTransients?.();
    (store as unknown as { runtimeStarted?: () => void }).runtimeStarted?.();
    store.resetExecution();
    store.startExecution();
    this.state = 'running';
    this.emit('started');

    this.abortController = new AbortController();

    try {
      await this.ensureLegacyPlayerController();

      // 关键：必须 return Promise，否则外层 await 无法等待脚本完成/暂停点
      const wrappedCode = `
        return (async function() {
          ${code}
        })()
      `;

      const executeFn = new Function('__player', '__engine__', wrappedCode);
      await executeFn(this.legacyPlayerController, this);

      if ((this.state as ExecutionStateV2) !== 'stopped') {
        this.state = 'idle';
        store.stopExecution();
        store.setCurrentBlockId(null);
      }

      (store as unknown as { runtimeCompleted?: (ok: boolean, error?: unknown) => void }).runtimeCompleted?.(true);
      this.emit('completed');
      return { ok: true };
    } catch (error) {
      if ((this.state as ExecutionStateV2) !== 'stopped') {
        this.state = 'error';
        store.setExecutionError();
      }
      (store as unknown as { runtimeCompleted?: (ok: boolean, error?: unknown) => void }).runtimeCompleted?.(false, error);
      this.emit('error', error);
      return { ok: false, error };
    } finally {
      this.abortController = null;
    }
  }

  async executeFromWorkspace(workspace: Blockly.Workspace): Promise<ExecutionResult> {
    // 启动一次“会话”，注册事件帽子积木，然后触发绿旗脚本
    this.workspace = workspace;
    await this.ensureLegacyPlayerController();

    const store = useStore.getState();
    if (this.state === 'running' || this.state === 'paused') this.stopExecution();
    this.currentLine = 0;
    this.stepMode = false;
    this.stepsToRun = 0;
    (store as unknown as { saveSelectionBeforeRun?: () => void }).saveSelectionBeforeRun?.();
    (store as unknown as { resetEditorTransients?: () => void }).resetEditorTransients?.();
    (store as unknown as { runtimeStarted?: () => void }).runtimeStarted?.();
    store.resetExecution();
    store.startExecution();
    this.state = 'running';
    this.emit('started');
    this.abortController = new AbortController();

    try {
      this.setupEventRuntime(workspace);
      this.timerStartMs = performance.now();
      this.startPollingTimers();
      void this.startPollingLoudness();

      // 触发：程序启动（立即）
      await this.triggerHatsByType('event_when_start');

      // 触发：场景加载完成（当前项目无明确hook，先立即触发一次作为最小可用）
      await this.triggerHatsByType('event_when_sceneloaded');

      // 触发：绿旗
      await this.triggerHatsByType('event_whenflagclicked');

      // 会话保持：只要未 stop，就持续运行（键盘/计时器/响度都可能触发脚本）
      // 这里不主动结束；用户点停止会 stopExecution。
      // 这里的 ok 仅代表“会话启动成功”，不是“脚本执行完毕”。
      return { ok: true };
    } catch (error) {
      if ((this.state as ExecutionStateV2) !== 'stopped') {
        this.state = 'error';
        store.setExecutionError();
      }
      (store as unknown as { runtimeCompleted?: (ok: boolean, error?: unknown) => void }).runtimeCompleted?.(false, error);
      this.emit('error', error);
      return { ok: false, error };
    }
  }

  broadcast(message: string): void {
    void this.broadcastWait(message);
  }

  async broadcastWait(message: string): Promise<void> {
    const msg = String(message ?? "");
    const id = ++this.nextBroadcastWaitId;
    return new Promise<void>((resolve) => {
      this.broadcastWaitResolvers.set(id, resolve);
      this.emitRuntime({
        type: RuntimeEventTypes.RUNTIME_BROADCAST,
        ts: Date.now(),
        source: "runtime",
        payload: { message: msg },
        meta: { broadcastWaitId: id },
      });
    });
  }

  getTimerSeconds(): number {
    if (!this.timerStartMs) return 0;
    return Math.max(0, (performance.now() - this.timerStartMs) / 1000);
  }

  private async ensureLegacyPlayerController() {
    if (this.legacyPlayerController) return;
    const legacyEngine = await import('./executionEngine');
    this.legacyPlayerController = (legacyEngine as unknown as { __getPlayerController?: () => unknown }).__getPlayerController?.() ?? null;
  }

  private setupEventRuntime(workspace: Blockly.Workspace) {
    this.teardownEventRuntime();

    this.eventReadModel = createEventReadModel();

    this.scripts.clear();
    this.broadcastHandlers.clear();
    this.keyHandlers.clear();
    this.anyKeyHandlers.clear();
    this.timerThresholdHandlers = [];
    this.loudnessThresholdHandlers = [];
    this.clickHandlers.clear();
    this.stageClickHandlers.clear();
    this.distanceHandlers = [];
    this.proximityHandlers = [];
    this.collisionHandlers = [];
    this.cloneHatIds = [];

    // 扫描所有顶层帽子积木（事件 + 克隆启动）
    const hats = workspace
      .getTopBlocks(true)
      .filter((b) => b.type.startsWith('event_') || b.type === 'control_start_as_clone');
    hats.forEach((hat) => {
      const next = hat.getNextBlock();
      if (!next) return;
      const code = javascriptGenerator.blockToCode(next);
      this.scripts.set(hat.id, String(code));

      // 广播接收
      if (hat.type === 'event_whenbroadcastreceived') {
        const msg = String(hat.getFieldValue('BROADCAST_OPTION') ?? '');
        if (msg) {
          const set = this.broadcastHandlers.get(msg) ?? new Set<string>();
          set.add(hat.id);
          this.broadcastHandlers.set(msg, set);
        }
      }

      // 键盘
      if (hat.type === 'event_whenkeypressed') {
        const key = String(hat.getFieldValue('KEY_OPTION') ?? '').toLowerCase();
        if (key === 'any') {
          this.anyKeyHandlers.add(hat.id);
        } else if (key) {
          const set = this.keyHandlers.get(key) ?? new Set<string>();
          set.add(hat.id);
          this.keyHandlers.set(key, set);
        }
      }

      // 计时器阈值
      if (hat.type === 'event_whentimer') {
        const input = hat.getInputTargetBlock('VALUE');
        const secondsText = input?.getFieldValue('NUM');
        const seconds = Number(secondsText ?? 0);
        if (Number.isFinite(seconds)) {
          this.timerThresholdHandlers.push({ hatId: hat.id, seconds });
        }
      }

      // 响度阈值（当响度 > X）
      if (hat.type === 'event_whengreaterthan') {
        const menu = String(hat.getFieldValue('WHENGREATERTHANMENU') ?? '');
        if (menu === 'LOUDNESS') {
          const input = hat.getInputTargetBlock('VALUE');
          const t = Number(input?.getFieldValue('NUM') ?? 0);
          if (Number.isFinite(t)) this.loudnessThresholdHandlers.push({ hatId: hat.id, threshold: t });
        }
      }

      // 点击角色
      if (hat.type === 'event_whenthisspriteclicked') {
        this.clickHandlers.add(hat.id);
      }

      // 点击舞台
      if (hat.type === 'event_whenstageclicked') {
        this.stageClickHandlers.add(hat.id);
      }

      // 距离/接近/碰撞（升级：运行时求值，支持表达式/变量）
      if (hat.type === 'event_when_distance' || hat.type === 'event_when_proximity') {
        const targetExpr = this.getInputExpr(hat, 'TARGET', '"目标1"');
        const distanceExpr = this.getInputExpr(hat, 'DISTANCE', '1');
        if (hat.type === 'event_when_distance') this.distanceHandlers.push({ hatId: hat.id, targetExpr, distanceExpr });
        else this.proximityHandlers.push({ hatId: hat.id, targetExpr, distanceExpr });
      }

      if (hat.type === 'event_when_collision') {
        const targetExpr = this.getInputExpr(hat, 'TARGET', '"目标1"');
        this.collisionHandlers.push({ hatId: hat.id, targetExpr });
      }

      if (hat.type === 'control_start_as_clone') {
        this.cloneHatIds.push(hat.id);
      }
    });

    // 键盘监听（停止后仍更新 pressedKeys / Read Model；Hat 仅总线在 running 时派发）
    this.keydownListener = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const mapped =
        key === ' ' ? 'space'
          : key === 'arrowup' ? 'up'
            : key === 'arrowdown' ? 'down'
              : key === 'arrowleft' ? 'left'
                : key === 'arrowright' ? 'right'
                  : key;

      // Phase3：pressedKeys
      this.pressedKeys.add(mapped);

      this.emitRuntime({
        type: RuntimeEventTypes.INPUT_KEY_DOWN,
        ts: Date.now(),
        source: "scene",
        payload: { key: mapped, rawKey: e.key },
      });
    };
    window.addEventListener('keydown', this.keydownListener);

    this.keyupListener = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const mapped =
        key === ' ' ? 'space'
          : key === 'arrowup' ? 'up'
            : key === 'arrowdown' ? 'down'
              : key === 'arrowleft' ? 'left'
                : key === 'arrowright' ? 'right'
                  : key;
      this.pressedKeys.delete(mapped);
    };
    window.addEventListener('keyup', this.keyupListener);

    // Phase3：鼠标监听（全局）
    this.mousedownListener = (e: MouseEvent) => {
      this.mouseDown = true;
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    };
    this.mouseupListener = (e: MouseEvent) => {
      this.mouseDown = false;
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    };
    this.mousemoveListener = (e: MouseEvent) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    };
    window.addEventListener('mousedown', this.mousedownListener);
    window.addEventListener('mouseup', this.mouseupListener);
    window.addEventListener('mousemove', this.mousemoveListener);

    this.startPollingSpatial();
  }

  private teardownEventRuntime() {
    this.clearPendingBroadcastWaits();
    if (this.keydownListener) {
      window.removeEventListener('keydown', this.keydownListener);
      this.keydownListener = null;
    }
    if (this.keyupListener) {
      window.removeEventListener('keyup', this.keyupListener);
      this.keyupListener = null;
    }
    if (this.mousedownListener) {
      window.removeEventListener('mousedown', this.mousedownListener);
      this.mousedownListener = null;
    }
    if (this.mouseupListener) {
      window.removeEventListener('mouseup', this.mouseupListener);
      this.mouseupListener = null;
    }
    if (this.mousemoveListener) {
      window.removeEventListener('mousemove', this.mousemoveListener);
      this.mousemoveListener = null;
    }
    if (this.timersIntervalId !== null) {
      window.clearInterval(this.timersIntervalId);
      this.timersIntervalId = null;
    }
    if (this.loudnessIntervalId !== null) {
      window.clearInterval(this.loudnessIntervalId);
      this.loudnessIntervalId = null;
    }
    if (this.spatialIntervalId !== null) {
      window.clearInterval(this.spatialIntervalId);
      this.spatialIntervalId = null;
    }
    if (this.audioStream) {
      this.audioStream.getTracks().forEach((t) => t.stop());
      this.audioStream = null;
    }
    if (this.audioContext) {
      void this.audioContext.close();
      this.audioContext = null;
      this.analyser = null;
    }
    if (this.videoIntervalId !== null) {
      window.clearInterval(this.videoIntervalId);
      this.videoIntervalId = null;
    }
    if (this.videoStream) {
      this.videoStream.getTracks().forEach((t) => t.stop());
      this.videoStream = null;
    }
    if (this.videoEl) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (this.videoEl as any).srcObject = null;
      } catch {
        // ignore
      }
      this.videoEl = null;
    }
    this.videoCtx = null;
    this.videoPrevData = null;
    this.videoMotion = 0;
    this.videoDirection = 0;
  }

  private async ensureVideoProcessing(): Promise<void> {
    if (this.videoIntervalId !== null) return;
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      this.videoStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });

      const video = document.createElement("video");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (video as any).srcObject = this.videoStream;
      video.muted = true;
      video.playsInline = true;
      await video.play().catch(() => {
        // 有些浏览器需要用户手势；允许降级为 0
      });

      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 48;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;

      this.videoEl = video;
      this.videoCtx = ctx;

      this.videoIntervalId = window.setInterval(() => {
        if (!this.videoEl || !this.videoCtx) return;
        // 可能尚未准备好画面
        try {
          this.videoCtx.drawImage(this.videoEl, 0, 0, canvas.width, canvas.height);
          const img = this.videoCtx.getImageData(0, 0, canvas.width, canvas.height);
          const data = img.data;
          if (this.videoPrevData) {
            let sum = 0;
            // 只采样亮度差（每 4 个 rgba）
            for (let i = 0; i < data.length; i += 4) {
              const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
              const pl = (this.videoPrevData[i] + this.videoPrevData[i + 1] + this.videoPrevData[i + 2]) / 3;
              sum += Math.abs(lum - pl);
            }
            const avg = sum / (data.length / 4); // 0~255
            this.videoMotion = Math.min(100, Math.max(0, (avg / 50) * 100)); // 粗略映射
            this.emitRuntime({
              type: RuntimeEventTypes.VIDEO_MOTION,
              ts: Date.now(),
              source: "video",
              payload: { motion: this.videoMotion },
            });
          }
          this.videoPrevData = new Uint8ClampedArray(data);
        } catch {
          // 忽略 draw/getImageData 失败
        }
      }, 100);
    } catch {
      // 摄像头不可用/拒绝权限：保持 0
      this.videoMotion = 0;
      this.videoDirection = 0;
    }
  }

  registerObject(
    objectKey: string,
    getPosition: () => { x: number; y: number; z: number },
    options?: {
      getRadius?: () => number;
      getHalfExtents?: () => { x: number; y: number; z: number };
      aliases?: string[];
      /** static：每帧从 Store 同步到刚体；dynamic：物理积分后批量写回 Store */
      physicsBodyType?: "static" | "dynamic";
      mass?: number;
      friction?: number;
      bounciness?: number;
      trigger?: boolean;
    }
  ) {
    const key = String(objectKey ?? "").trim();
    if (!key) return;
    this.objects.set(key, { getPosition, getRadius: options?.getRadius, getHalfExtents: options?.getHalfExtents });

    const aliases = (options?.aliases ?? []).map((a) => String(a ?? "").trim()).filter(Boolean);
    if (aliases.length) {
      const set = this.objectKeyToAliases.get(key) ?? new Set<string>();
      aliases.forEach((a) => {
        this.objectAliases.set(a, key);
        set.add(a);
      });
      this.objectKeyToAliases.set(key, set);
    }

    // 物理：同步注册（若未启用则仅保存 descriptor，启用后会补建 body）
    this.physics.registerObject({
      objectKey: key,
      getPosition,
      getHalfExtents: options?.getHalfExtents,
      getRadius: options?.getRadius,
      type: options?.physicsBodyType ?? "static",
      mass: options?.mass,
      friction: options?.friction,
      bounciness: options?.bounciness,
      trigger: options?.trigger,
    });
  }

  unregisterObject(objectKey: string) {
    const key = String(objectKey ?? "").trim();
    if (!key) return;
    this.objects.delete(key);
    const aliases = this.objectKeyToAliases.get(key);
    if (aliases) {
      aliases.forEach((a) => {
        const mapped = this.objectAliases.get(a);
        if (mapped === key) this.objectAliases.delete(a);
      });
      this.objectKeyToAliases.delete(key);
    }

    this.physics.unregisterObject(key);
  }

  spriteClicked(objectKeyOrAlias: string) {
    // 最小可用：当前引擎只有“玩家角色”有脚本；避免目标物体误触发
    const raw = String(objectKeyOrAlias ?? "").trim();
    const key = this.resolveObjectKey(raw) ?? raw;
    this.lastClickedSpriteName = key;
    this.emitRuntime({
      type: RuntimeEventTypes.SCENE_SPRITE_CLICKED,
      ts: Date.now(),
      source: "scene",
      payload: { spriteKey: key },
    });
    this.emit('spriteClicked', { spriteName: key });
  }

  stageClicked() {
    this.lastClickedSpriteName = null;
    const ts = Date.now();
    this.lastStageClickAtMs = ts;
    this.emitRuntime({
      type: RuntimeEventTypes.SCENE_STAGE_CLICKED,
      ts,
      source: "scene",
      payload: {},
    });
  }

  getLastClickedSpriteName() {
    return this.lastClickedSpriteName;
  }

  getLastStageClickAtMs() {
    return this.lastStageClickAtMs;
  }

  /** 克隆创建后调用：依次执行所有「当作为克隆体启动时」帽子下的脚本 */
  async runCloneStartScripts(): Promise<void> {
    if (this.state !== 'running' && this.state !== 'paused') return;
    for (const hatId of this.cloneHatIds) {
      await this.runHatScript(hatId);
      if ((this.state as ExecutionStateV2) === 'stopped') break;
    }
  }

  private startPollingSpatial() {
    if (this.distanceHandlers.length === 0 && this.proximityHandlers.length === 0 && this.collisionHandlers.length === 0) return;

    const fired = new Set<string>();
    this.spatialIntervalId = window.setInterval(() => {
      if (this.state !== 'running') return;

      const playerObj = this.objects.get('角色1') ?? this.objects.get('player');
      const playerPos = playerObj?.getPosition();
      if (!playerPos) return;

      const dist = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
      };

      const evalString = (expr: string) => {
        try {
          const fn = new Function('__player', '__engine__', `return (${expr});`);
          return String(fn(this.legacyPlayerController, this));
        } catch {
          return '';
        }
      };

      const evalNumber = (expr: string) => {
        try {
          const fn = new Function('__player', '__engine__', `return (${expr});`);
          const v = Number(fn(this.legacyPlayerController, this));
          return Number.isFinite(v) ? v : NaN;
        } catch {
          return NaN;
        }
      };

      // 距离/接近（一次性触发）
      [...this.distanceHandlers, ...this.proximityHandlers].forEach(({ hatId, targetExpr, distanceExpr }) => {
        if (fired.has(hatId)) return;
        const targetName = evalString(targetExpr).trim();
        const distance = evalNumber(distanceExpr);
        if (!targetName || !Number.isFinite(distance)) return;
        const targetPos = this.objects.get(targetName)?.getPosition();
        if (!targetPos) return;
        if (dist(playerPos, targetPos) < distance) {
          fired.add(hatId);
          void this.runHatScript(hatId);
        }
      });

      // 碰撞（一次性触发）：优先AABB（适配非等比缩放），回退包围球
      this.collisionHandlers.forEach(({ hatId, targetExpr }) => {
        if (fired.has(hatId)) return;
        const targetName = evalString(targetExpr).trim();
        if (!targetName) return;
        const targetObj = this.objects.get(targetName);
        const targetPos = targetObj?.getPosition();
        if (!targetPos) return;
        const he1 = playerObj?.getHalfExtents?.();
        const he2 = targetObj?.getHalfExtents?.();
        const aabbHit = he1 && he2
          ? (Math.abs(playerPos.x - targetPos.x) < (he1.x + he2.x)
            && Math.abs(playerPos.y - targetPos.y) < (he1.y + he2.y)
            && Math.abs(playerPos.z - targetPos.z) < (he1.z + he2.z))
          : null;

        const sphereHit = (() => {
          const r1 = playerObj?.getRadius?.() ?? 0.85;
          const r2 = targetObj?.getRadius?.() ?? 0.85;
          return dist(playerPos, targetPos) < (r1 + r2);
        })();

        if (aabbHit ?? sphereHit) {
          fired.add(hatId);
          void this.runHatScript(hatId);
        }
      });
    }, 50);
  }

  private getInputExpr(hat: Blockly.Block, inputName: string, fallbackExpr: string) {
    try {
      const code = javascriptGenerator.valueToCode(hat, inputName, Order.NONE);
      const trimmed = String(code ?? '').trim();
      return trimmed || fallbackExpr;
    } catch {
      return fallbackExpr;
    }
  }

  private startPollingTimers() {
    if (this.timerThresholdHandlers.length === 0) return;
    const fired = new Set<string>();
    this.timersIntervalId = window.setInterval(() => {
      if (this.state !== 'running') return;
      const t = this.getTimerSeconds();
      this.timerThresholdHandlers.forEach(({ hatId, seconds }) => {
        if (fired.has(hatId)) return;
        if (t > seconds) {
          fired.add(hatId);
          this.emitRuntime({
            type: RuntimeEventTypes.RUNTIME_TIMER_THRESHOLD,
            ts: Date.now(),
            source: "runtime",
            payload: { hatId, seconds },
          });
        }
      });
    }, 50);
  }

  private async startPollingLoudness() {
    if (this.loudnessThresholdHandlers.length === 0) return;

    try {
      // 最小可用：按需申请麦克风
      this.audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext!)();
      const source = this.audioContext.createMediaStreamSource(this.audioStream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 1024;
      source.connect(this.analyser);

      const fired = new Set<string>();
      const data = new Uint8Array(this.analyser.fftSize);
      this.loudnessIntervalId = window.setInterval(() => {
        if (this.state !== 'running' || !this.analyser) return;
        this.analyser.getByteTimeDomainData(data);
        // RMS -> 0~100（粗略映射）
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        const loudness = Math.min(100, Math.max(0, rms * 140));
        this.currentLoudness = loudness;

        this.loudnessThresholdHandlers.forEach(({ hatId, threshold }) => {
          if (fired.has(hatId)) return;
          if (loudness > threshold) {
            fired.add(hatId);
            this.emitRuntime({
              type: RuntimeEventTypes.AUDIO_LOUDNESS_THRESHOLD,
              ts: Date.now(),
              source: "audio",
              payload: { hatId, threshold },
            });
          }
        });
      }, 50);
    } catch (e) {
      // 麦克风不可用时：不触发响度事件，但不影响其他功能
      this.currentLoudness = 0;
      this.emit('warning', { type: 'mic', error: e });
    }
  }

  private async triggerHatsByType(type: string) {
    if (!this.workspace) return;
    const hats = this.workspace.getTopBlocks(true).filter((b) => b.type === type);
    for (const hat of hats) {
      await this.runHatScript(hat.id);
      if (this.state === 'stopped') break;
    }
  }

  private async runHatScript(hatId: string): Promise<void> {
    const code = this.scripts.get(hatId);
    if (!code) return;
    const task = this.runScriptCode(code);
    this.runningTasks.add(task);
    try {
      await task;
    } finally {
      this.runningTasks.delete(task);
    }
  }

  private async runScriptCode(code: string): Promise<void> {
    if (this.state !== 'running' && this.state !== 'paused') return;
    if (!this.legacyPlayerController) await this.ensureLegacyPlayerController();
    // 关键：return Promise，确保脚本错误可被捕获且可被 await
    const wrappedCode = `
      return (async function() {
        ${code}
      })()
    `;
    const fn = new Function('__player', '__engine__', wrappedCode);
    await fn(this.legacyPlayerController, this);
  }
}

export const executionEngineV2 = new ExecutionEngineV2();

