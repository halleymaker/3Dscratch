export type CameraViewMode = "orbit" | "fp" | "tp";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CameraControlsApi {
  setControlsEnabled(enabled: boolean): void;
  setTarget(target: Vec3): void;
  setPosition(position: Vec3): void;
  lookAt(target: Vec3): void;
  reset(): void;
}

export interface CameraSystemDeps {
  resolveObjectPosition: (objectKeyOrAlias: string) => Vec3 | null;
}

/**
 * 里程碑3：CameraSystem（最小可用）
 * - 通过引擎门面驱动：cameraFollow / switchView
 * - Scene 只注册最小 CameraControlsApi，不直接读写引擎内部
 * - 为避免 OrbitControls 抖动：follow 模式下禁用 controls，orbit 模式启用
 */
export class CameraSystem {
  private api: CameraControlsApi | null = null;
  private mode: CameraViewMode = "orbit";
  private followKey: string | null = null;
  private externalControlsDisabled = false;

  private intervalId: number | null = null;
  private deps: CameraSystemDeps;

  constructor(deps: CameraSystemDeps) {
    this.deps = deps;
  }

  registerControls(api: CameraControlsApi | null) {
    this.api = api;
    // 重新注册时，立刻把当前模式/跟随状态应用一次
    this.applyMode();
    this.startOrStopLoop();
  }

  switchView(mode: CameraViewMode) {
    this.mode = mode;
    this.applyMode();
    this.startOrStopLoop();
  }

  cameraFollow(targetKey: string | null) {
    const t = String(targetKey ?? "").trim();
    this.followKey = t ? t : null;
    this.applyMode();
    this.startOrStopLoop();
  }

  stop() {
    this.followKey = null;
    this.mode = "orbit";
    this.stopLoop();
    this.applyMode();
  }

  /** 编辑器交互（如 TransformControls 拖拽）期间，临时禁用 OrbitControls */
  setControlsDisabled(disabled: boolean) {
    this.externalControlsDisabled = Boolean(disabled);
    this.applyMode();
  }

  getMode(): CameraViewMode {
    return this.mode;
  }

  getFollowKey(): string | null {
    return this.followKey;
  }

  private startOrStopLoop() {
    if (!this.api) return;
    const shouldRun = Boolean(this.followKey) && (this.mode === "fp" || this.mode === "tp");
    if (shouldRun) this.startLoop();
    else this.stopLoop();
  }

  private startLoop() {
    if (this.intervalId != null) return;
    this.intervalId = window.setInterval(() => this.tick(), 16);
  }

  private stopLoop() {
    if (this.intervalId == null) return;
    window.clearInterval(this.intervalId);
    this.intervalId = null;
  }

  private applyMode() {
    if (!this.api) return;
    const followActive = Boolean(this.followKey) && (this.mode === "fp" || this.mode === "tp");
    this.api.setControlsEnabled(!this.externalControlsDisabled && !followActive && this.mode === "orbit");
    if (this.mode === "orbit") {
      // 不强行复位相机，以免用户手动调过的视角被覆盖
      return;
    }
    this.tick();
  }

  private tick() {
    if (!this.api) return;
    if (!this.followKey) return;
    const pos = this.deps.resolveObjectPosition(this.followKey);
    if (!pos) return;

    const target = { x: pos.x, y: pos.y, z: pos.z };

    if (this.mode === "fp") {
      // 第一人称：相机在目标“眼睛”位置，锁定朝向
      const camPos = { x: pos.x, y: pos.y + 0.8, z: pos.z };
      this.api.setTarget(target);
      this.api.setPosition(camPos);
      this.api.lookAt({ x: target.x, y: target.y + 0.6, z: target.z + 1 });
      return;
    }

    if (this.mode === "tp") {
      // 第三人称：相机在后上方固定偏移
      const camPos = { x: pos.x + 4, y: pos.y + 3, z: pos.z + 6 };
      this.api.setTarget({ x: target.x, y: target.y + 0.6, z: target.z });
      this.api.setPosition(camPos);
      this.api.lookAt({ x: target.x, y: target.y + 0.6, z: target.z });
      return;
    }
  }
}

